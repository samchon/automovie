import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFormation,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILaid as IHumanFormationPathLaid } from "../human-formation-path/ILaid";
import { lay as humanFormationPathLay } from "../human-formation-path/lay";
import { prepareFormationTrajectoryFrame } from "../prepareFormationTrajectoryFrame";
import { ACCELERATION as HUMAN_FORMATION_ACCELERATION } from "./ACCELERATION";
import type { AssignRule as HumanFormationAssignRule } from "./AssignRule";
import type { IPrepared as IHumanFormationPrepared } from "./IPrepared";
import { SAMPLE as HUMAN_FORMATION_SAMPLE } from "./SAMPLE";
import { TURN as HUMAN_FORMATION_TURN } from "./TURN";
import { count as humanFormationCount } from "./count";
import { local as humanFormationLocal } from "./local";
import { place as humanFormationPlace } from "./place";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { requireHumanValidation } from "../../human-refusal-diagnostics/requireHumanValidation";

/*
 * Formations: validating one, and reading where each member's slot stands at a
 * film second, the way it travels between two seconds, and which member takes
 * which slot.
 *
 * A slot is laid by the engine's `formationSlotPosition` in its block's own
 * frame (the layout's geometry and dressing have that one owner), its depth
 * turned to run from the front rank to the rear, then turned by the block's
 * facing, moved by its offset and placed in the formation's frame at that
 * second. A member keeps its slot by its own travel: a cadenced march walks the
 * slot's way (`path`) and lets its step give, a free walk follows the slot by
 * speed matching (`walkStation`).
 */

/**
 * Prepare a formation for reading: a path frame is laid once
 * (`HumanFormationPath.lay`, at the frame's acceleration and turn or
 * `ACCELERATION` and `TURN`), and the frame and slots are then read from it.
 *
 * @param formation The formation.
 * @returns The prepared formation.
 * @throws {Error} When a path frame cannot be laid.
 */
export function prepare(
  formation: IAutoMovieMotionHumanFormation,
): IHumanFormationPrepared {
  return requireHumanValidation(admitFormation(formation));
}

/** Prepare the formation and retain any usable path-frame prefix. */
export function admitFormation(
  formation: IAutoMovieMotionHumanFormation,
): IAutoMovieResult<IHumanFormationPrepared, IAutoMovieMotionError, IHumanFormationPrepared | null> {
  const f: IAutoMovieMotionHumanFormation.IFrame = formation.frame;
  const trajectory: ReturnType<typeof prepareFormationTrajectoryFrame> | undefined =
    f.kind === "trajectory" ? prepareFormationTrajectoryFrame(f) : undefined;
  if (trajectory?.success === false) return trajectory;
  const pathResult =
    f.kind === "path"
      ? humanFormationPathLay(
          f,
          f.acceleration ?? HUMAN_FORMATION_ACCELERATION,
          f.turn ?? HUMAN_FORMATION_TURN,
        )
      : undefined;
  if (pathResult?.success === false && pathResult.value === null)
    return { ...pathResult, value: null };
  const laid: IHumanFormationPathLaid | null = pathResult?.value ?? null;
  // The frame by its kind, chosen once: a fixed, path or trajectory frame
  // reads no guide; a guide frame reads the guide's placed root.
  const frame: IHumanFormationPrepared["frame"] =
    f.kind === "fixed"
      ? (): IAutoMovieMotionHumanFormation.IFrameResult => ({
          at: f.at,
          heading: f.heading,
        })
      : f.kind === "path"
        ? (t: number): IAutoMovieMotionHumanFormation.IFrameResult =>
            laid!.at(t)
        : f.kind === "trajectory"
          ? trajectory!.value
          : (
              t: number,
              read?: IAutoMovieMotionHumanFormation.Reader,
            ): IAutoMovieMotionHumanFormation.IFrameResult => {
              if (read === undefined)
                throw createHumanMotionAbort({
                  kind: "participant",
                  axis: "frame",
                  value: f.subject,
                  reason: `the formation follows ${f.subject}, whose placed path is read only while the performance places its members`,
                  fix: "read the slot from a law's context, or give the formation a fixed or path frame",
                });
              const root: IAutoMovieMotionHumanActionContext.IRoot = read(
                f.subject,
                t,
              );
              return {
                at: { x: root.position.x, y: 0, z: root.position.z },
                heading: root.yaw,
              };
            };
  const slot: IHumanFormationPrepared["slot"] = (index: number) => {
    const spot: IAutoMovieMotionHumanFormation.ILocal = humanFormationLocal(
      formation,
      index,
    );
    return (
      t: number,
      read?: IAutoMovieMotionHumanFormation.Reader,
    ): IAutoMovieMotionHumanFormation.ISlot => {
      const origin: IAutoMovieMotionHumanFormation.IFrameResult = frame(
        t,
        read,
      );
      return {
        at: humanFormationPlace(origin, spot),
        heading: origin.heading + spot.facing,
        block: spot.block,
        rank: spot.rank,
        file: spot.file,
      };
    };
  };
  const path: IHumanFormationPrepared["path"] = (index: number) => {
    // A slot outside the formation is refused after the way's own bounds, as
    // the way's reader states them first.
    let spot: IAutoMovieMotionHumanFormation.ILocal | undefined;
    let outside: unknown;
    try {
      spot = humanFormationLocal(formation, index);
    } catch (error) {
      outside = error;
    }
    return (
      start: number,
      end: number,
      step: number = HUMAN_FORMATION_SAMPLE,
      read?: IAutoMovieMotionHumanFormation.Reader,
    ): IAutoMovieMotionHumanFormation.ISample[] => {
      if (end <= start || step <= 0)
        throw new RangeError(
          `A slot's way runs forward in positive steps: ${start} to ${end} by ${step}`,
        );
      if (spot === undefined) throw outside;
      const last: number = Math.ceil((end - start) / step - 1e-9);
      const samples: IAutoMovieMotionHumanFormation.ISample[] = [];
      for (let k: number = 0; k <= last; ++k) {
        const t: number = k === last ? end : start + k * step;
        const at: IAutoMovieVector3 = humanFormationPlace(frame(t, read), spot);
        samples.push({ time: t, x: at.x, y: at.y, z: at.z });
      }
      return samples;
    };
  };
  const assign: IHumanFormationPrepared["assign"] = (
    members: readonly IAutoMovieVector3[],
    rule: HumanFormationAssignRule,
  ) => {
    const slots: number = humanFormationCount(formation);
    if (members.length > slots)
      throw createHumanMotionAbort({
        kind: "parameter",
        axis: "members",
        value: members.length,
        feasible: { kind: "range", minimum: 0, maximum: slots, unit: "" },
        reason: `${members.length} members cannot take distinct slots of ${slots}`,
        fix: "give the formation a slot for every member",
      });
    if (rule === "order")
      return (): number[] =>
        members.map((_: IAutoMovieVector3, i: number): number => i);
    const readers: ReturnType<IHumanFormationPrepared["slot"]>[] = [];
    for (let s: number = 0; s < slots; ++s) readers.push(slot(s));
    return (
      t: number,
      read?: IAutoMovieMotionHumanFormation.Reader,
    ): number[] => {
      const points: IAutoMovieVector3[] = readers.map(
        (at: ReturnType<IHumanFormationPrepared["slot"]>): IAutoMovieVector3 =>
          at(t, read).at,
      );
      return AutoMovieEngineMath.assignMinimumCost(
        members.map((m: IAutoMovieVector3): number[] =>
          points.map((p: IAutoMovieVector3): number =>
            Math.hypot(p.x - m.x, p.z - m.z),
          ),
        ),
      );
    };
  };
  const end: number | null =
    f.kind === "path"
      ? laid!.end
      : f.kind === "trajectory"
        ? (f.samples[f.samples.length - 1]?.time ?? null)
        : null;
  const value: IHumanFormationPrepared = { formation, end, frame, slot, path, assign };
  return pathResult === undefined ? { success: true, value } : { ...pathResult, value };
}
