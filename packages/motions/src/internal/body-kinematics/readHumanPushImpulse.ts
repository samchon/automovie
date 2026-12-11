import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionAirborneTakeoff,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieResult,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceImpulsed,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepare as humanForcePrepare } from "../force-exchange/human-force/prepare";
import { prepareWithin as humanForcePrepareWithin } from "../force-exchange/human-force/prepareWithin";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import {
  prepareAssembleHumanPosture,
} from "./prepareAssembleHumanPosture";
import { preparePoseBones } from "./preparePoseBones";
import { isHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import type { IHumanMotionAbortProps } from "../human-refusal-diagnostics/IHumanMotionAbortProps";

/** Integrate the admitted pushes once while preparing a reaction. */
export function readHumanPushImpulse(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanForce.IImpulseProps,
): IAutoMovieResult<IAutoMovieMotionHumanForceImpulsed, IAutoMovieMotionError, null> {
  const findings: IHumanMotionAbortProps[] = [];
  const { start, end } = props;
  if (end <= start)
    findings.push({
      kind: "parameter",
      axis: "end",
      value: end,
      feasible: {
        kind: "range", minimum: start, maximum: Infinity, open: "minimum", unit: "s",
      },
      reason: "the impulse window must have positive duration",
      fix: "end the window after its start",
    });
  const subject: string = props.subject ?? context.subject;
  let other: IAutoMovieMotionHumanPerformerReader | undefined;
  if (subject !== context.subject) {
    try {
      other = context.performer(subject);
    } catch (error) {
      if (!(isHumanMotionAbort(error)) ||
        error.kind !== "participant" || error.axis !== "performer" || error.value !== subject)
        throw error;
      findings.push({
        kind: "participant",
        axis: "subject",
        value: subject,
        feasible: error.feasible,
        reason: "the pushed performer is absent",
        fix: "name a performer of this performance",
      });
    }
    if (props.pushes === undefined)
      findings.push({
        kind: "parameter",
        axis: "pushes",
        value: props.pushes,
        feasible: null,
        reason: "the occurrence reads performance forces only for its own performer",
        fix: "pass the other performer's pushes explicitly",
      });
  }
  if (findings.length !== 0) return humanValidationFailure(context, findings, start);
  const body: IAutoMovieMotionHumanActionContext["body"] = other?.body ?? context.body;
  const pushes: readonly IAutoMovieMotionHumanForce[] =
    props.pushes?.map(humanForcePrepare) ?? context.forces?.(start, end) ?? [];
  const from: number = start + context.offset;
  const until: number = end + context.offset;
  const read = prepareHumanBeneath(context);
  const assemble = prepareAssembleHumanPosture(body);
  let impulse: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let weight: number = 0;
  let weightedHeight: number = 0;
  const within = humanForcePrepareWithin(pushes, subject);
  for (const push of within(from, until)) {
    const site = push.at;
    const frame = site.type === "region"
      ? body.surfaces.regions[site.region]
      : site;
    const ownBones = other === undefined
      ? preparePoseBones(body, [frame.bone])
      : undefined;
    const memberBones = other?.prepareBones([frame.bone]);
    function height(t: number): number {
      const bones: IAutoMovieResolvedBones =
        memberBones?.(t) ?? ownBones!(assemble(read(t - context.offset)).pose);
      const bone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[frame.bone]]!;
      return bone.worldPosition.y +
        AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, frame.point).y;
    }
    if (push.kind === "impulse") {
      impulse = AutoMovieEngineVector3.add(impulse, push.impulse);
      const magnitude: number = AutoMovieEngineVector3.length(push.impulse);
      if (magnitude > 0) {
        weight += magnitude;
        weightedHeight += magnitude * height(push.time);
      }
      continue;
    }
    const force = push.force;
    const opened: number = Math.max(from, push.start);
    const closed: number = Math.min(until, push.end);
    const integral: number[] = AutoMovieEngineMotionAirborneTakeoff.prepareQuadrature(
      {
        start: opened,
        end: closed,
        read: (t: number): readonly number[] => {
          const value: IAutoMovieVector3 = force.type === "constant"
            ? force.value
            : force.read(t);
          const size: number = AutoMovieEngineVector3.length(value);
          return [
            value.x,
            value.y,
            value.z,
            size,
            size === 0 ? 0 : size * height(t),
          ];
        },
        tolerance: AutoMovieEngineFilmTolerance.REFINEMENT,
        prepareError: () => ({
          error: (parts: readonly number[]): number => Math.max(...parts),
        }),
      },
    );
    impulse = AutoMovieEngineVector3.add(impulse, force.type === "constant"
      ? AutoMovieEngineVector3.scale(force.value, closed - opened)
      : { x: integral[0]!, y: integral[1]!, z: integral[2]! });
    weight += integral[3]!;
    weightedHeight += integral[4]!;
  }
  return {
    success: true,
    value: {
      impulse,
      velocity: AutoMovieEngineVector3.scale(impulse, 1 / body.massModel.mass),
      height: weight === 0 ? 0 : weightedHeight / weight,
    },
  };
}
