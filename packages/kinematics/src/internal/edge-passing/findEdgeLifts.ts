import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { holdOf } from "../contact-resting/holdOf";
import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { relativeMotion } from "../frame-moving/relativeMotion";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { isOnLoose } from "../loose-running/isOnLoose";
import { standLooseFrame } from "../loose-running/standLooseFrame";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { decidingSeconds } from "../schedule-setting/decidingSeconds";
import { statementInterval } from "../schedule-setting/statementInterval";
import { sharesUnknown } from "../span-correcting/sharesUnknown";
import { approachOf } from "../target-solving/approachOf";
import type { IEdgeLift } from "./IEdgeLift";
import type { IEdgeMover } from "./IEdgeMover";
import { findEdgeMover } from "./findEdgeMover";

/**
 * Find where a movement stays below the height that a relation asks for just outside its time.
 *
 * The free frame has the stated height over the place at which it was held after a fixed share of the
 * time to the next second that decides it, as a foot is up early in its step. The other end
 * of that time has the same share. What a frame that is lifted at both loses between them is read
 * from the lifted movement, because a leg on hinges sinks there and a slider does not.
 *
 * The rise takes a share of the time of its own way, so it asks for accelerations of the size that
 * this way has.
 *
 * A surface that moves by itself counts where the contact has it, because its own movement follows
 * later.
 *
 * @param step Number of the step whose bodies are looked at.
 * @param keepClear Also return a zero lift where the height is met, to check the gap between two contacts.
 */
export function findEdgeLifts(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "runs">,
  step: number,
  keepClear: boolean = false,
): IAutoMovieStagingResult<readonly IEdgeLift[], readonly IEdgeLift[]> {
  const { pieces } = movement;
  const { staging, schedule: { seconds }, steps } = timed;
  const { distance } = staging.staging.tolerance;
  const lifts: IEdgeLift[] = [];
  const findings: IPasses.IFinding[] = [];
  let given: readonly IRootSection[] | undefined;
  const sections = (): readonly IRootSection[] => (given ??=
    rootSections(timed, true));
  let stretchesByBody: Map<number, { readonly from: number; readonly to: number }[]> | undefined;
  const stretchesOf = (body: number): readonly { readonly from: number; readonly to: number }[] => {
    if (stretchesByBody === undefined) {
      stretchesByBody = new Map();
      const all = steps[step]!.stretches;
      for (let i: number = 0; i < all.length; ++i) {
        const one = all[i]!;
        let list = stretchesByBody.get(one.body);
        if (list === undefined) {
          list = [];
          stretchesByBody.set(one.body, list);
        }
        list.push(one);
      }
    }
    return stretchesByBody.get(body) ?? EMPTY_STRETCHES;
  };
  let relationsByPair: Map<string, number[]> | undefined;
  const pairKeyOf = (relation: number): string => {
    const frames = staging.statements[relation]!.frames;
    const a: number = bodyOf(frames[0]!);
    const b: number = bodyOf(frames[1]!);
    return a <= b ? `${a}:${b}` : `${b}:${a}`;
  };
  const samePairRelations = (relation: number): readonly number[] => {
    if (relationsByPair === undefined) {
      relationsByPair = new Map();
      for (let number: number = 0; number < staging.statements.length; ++number) {
        if (staging.statements[number]!.statement.type !== "relation") continue;
        const key: string = pairKeyOf(number);
        let list = relationsByPair.get(key);
        if (list === undefined) {
          list = [];
          relationsByPair.set(key, list);
        }
        list.push(number);
      }
    }
    return relationsByPair.get(pairKeyOf(relation)) ?? EMPTY_NUMBERS;
  };
  for (const [number, { statement, frames }] of staging.statements.entries()) {
    if (statement.type !== "relation") continue;
    const during: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    for (const edge of ["begin", "end"] as const) {
      const clear: number = statement[edge]?.clear ?? 0;
      const contact: number = edge === "begin" ? during.start : during.end;
      if (clear <= 0 || contact === undefined) continue;
      const pair: readonly IAutoMovieResolvedFrame[] = frames.slice(0, 2);
      const loose: number = pair.findIndex(isOnLoose);
      const mover: IEdgeMover | null = findEdgeMover(timed, number, {
        edge,
        contact,
        sections,
      });
      if (mover === null) {
        // Two bodies of which none may move ask for nothing. What moves by itself goes where its laws lead it.
        if (loose !== -1)
          findings.push(
            placeFinding(staging, number, stagingFinding({
              kind: "missed",
              severity: "warning",
              segments: [edge, "clear"],
              value: clear,
              expected: "A frame that the relation may move, on something that is led",
              reason: "One side moves by itself and nothing may move the other one, so no way is lifted. How far both part follows from their movement.",
              fix: "Let the relation move the body on the other side, or leave the clearance out.",
            })),
          );
        continue;
      }
      const { moving, body, last, held: holding } = mover;
      const gap: IAutoMovieMotionInterval | null = gapOf(
        number,
        edge,
        contact,
        mover,
      );
      if (gap === null) continue;
      const outside: AutoMovieCompilerSide = edge === "end" ? "right" : "left";
      let stood: readonly IAutoMovieResolvedFrame[] = pair;
      if (loose === 0 || loose === 1) {
        const stands: ReturnType<typeof standLooseFrame> = standLooseFrame(
          timed,
          movement,
          number,
          loose,
          contact,
          outside,
        );
        if (!stands.success) {
          findings.push(...findingsOf(stands));
          continue;
        }
        stood =
          pair.map((frame, place) => (place === loose ? stands.value : frame));
      }

      const placeAt = (
        second: number,
        side: AutoMovieCompilerSide,
      ): IAutoMovieStagingResult<Float64Array> => {
        const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
          timed,
          pieces,
          stood,
          second,
          side,
        );
        return read.success
          ? {
              success: true,
              value: relativeMotion(read.value[0]!, read.value[1]!).place.values,
            }
          : read;
      };
      const held: IAutoMovieStagingResult<Float64Array> = placeAt(
        contact,
        outside,
      );
      if (!held.success) {
        findings.push(...findingsOf(held));
        continue;
      }
      const second: number = riseIn(gap, edge);
      const there: IAutoMovieStagingResult<Float64Array> = placeAt(
        second,
        "left",
      );
      if (!there.success) {
        findings.push(...findingsOf(there));
        continue;
      }
      const level: number = Math.max(held.value[1]!, 0) + clear;
      const height: number = level - there.value[1]!;
      if (height <= distance && !keepClear) continue;
      lifts.push({
        statement: number,
        edge,
        moving,
        frames: stood,
        interval: gap,
        second,
        height: height <= distance ? 0 : height,
        level,
        lasts: edge === "end" && gap.end === seconds[staging.bodies[body]!.to]! && !decidingSeconds(timed, [last]).some((
          one,
        ) => one > contact),
        held: holding,
      });
    }
  }
  return answerWith(lifts, findings);

  /** From a contact to the next second that decides its frame, or `null` when it does not move away in this step. */
  function gapOf(
    relation: number,
    edge: "begin" | "end",
    contact: number,
    { moving, body, last }: IEdgeMover,
  ): IAutoMovieMotionInterval | null {
    const life: IAutoMovieMotionInterval | null = lifeOfFrames(
      staging,
      seconds,
      staging.statements[relation]!.frames.slice(0, 2),
      { start: seconds[0]!, end: seconds[1]! },
    );
    if (life === null) return null;
    const own: IAutoMovieMotionInterval | undefined = stretchesOf(body)
      .map(({ from, to }) => ({ start: Math.max(life.start, seconds[from]!), end: Math.min(life.end, seconds[to]!) }))
      .find(({ start, end }) => (edge === "end" ? start <= contact && contact < end : start < contact && contact <= end));
    if (own === undefined) return null;
    const borders: readonly number[] = decidingSeconds(timed, [last]);
    const approach =
      edge === "begin" ? approachOf(staging.statements[relation]!) : null;
    const approachFrom: number =
      approach !== null &&
      approach.from !== null &&
      seconds[approach.from]! < Infinity
        ? seconds[approach.from]!
        : -Infinity;
    const gap: IAutoMovieMotionInterval =
      edge === "end"
        ? {
            start: contact,
            end: Math.min(
              own.end,
              ...borders.filter((second) => second > contact),
            ),
          }
        : {
            start: Math.max(
              own.start,
              approachFrom,
              ...borders.filter((second) => second < contact),
            ),
            end: contact,
          };
    if (gap.start >= gap.end) return null;
    // Another relation of the same bodies that keeps the frame down leaves nothing to lift.
    const middle: number = (gap.start + gap.end) / 2;
    const candidates: readonly number[] = samePairRelations(relation);
    let isHeld: boolean = false;
    for (let i: number = 0; i < candidates.length; ++i) {
      const number: number = candidates[i]!;
      if (
        number === relation ||
        !sharesUnknown(timed.reads.statements[number]!.may, [last])
      )
        continue;
      const { start, end }: IAutoMovieMotionInterval = statementInterval(staging, seconds, number);
      if (
        start <= middle &&
        middle <= end &&
        keepsDown(number, relation, moving, [[contact, edge === "end" ? "right" : "left"], [riseIn(gap, edge), "left"]])
      ) {
        isHeld = true;
        break;
      }
    }
    return isHeld ? null : gap;
  }

  /**
   * Whether one relation leaves the frame of another one no way along the normal of that.
   *
   * One that holds place and turns does so wherever its own frame is. One that leaves a turn open
   * does so only at the same point of the body, as a heel rises over toes that stay. Along the ground
   * it may leave the place open, as long as both have the same normal at all these times.
   */
  function keepsDown(
    one: number,
    other: number,
    moving: 0 | 1,
    times: readonly (readonly [second: number, side: AutoMovieCompilerSide])[],
  ): boolean {
    const hold: ReturnType<typeof holdOf> = holdOf(staging, one);
    const holds = (name: (typeof AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES)[number]): boolean => {
      const type: string | undefined = hold[name]?.type;
      return type === undefined || type === "held" || type === "kept";
    };
    if (AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.every(holds)) return true;
    if (!holds("y")) return false;
    const body: number = bodyOf(staging.statements[other]!.frames[moving]!);
    const [frames, theirs] = [one, other].map((number) =>
      staging.statements[number]!.frames.slice(0, 2),
    );
    const own: IAutoMovieResolvedFrame | undefined = frames!.find(
      (frame) => bodyOf(frame) === body,
    );
    const under: IAutoMovieResolvedFrame | undefined = frames!.find(
      (frame) => frame !== own,
    );
    const point: IAutoMovieResolvedFrame = theirs![moving]!;
    if (own?.type !== "fixed" || under === undefined || point.type !== "fixed")
      return false;
    if (
      own.link !== point.link ||
      AutoMovieGeometryVector3.distance(own.transform.position, point.transform.position) > distance
    )
      return false;
    if (holds("x") && holds("z")) return true;
    return times.every(([second, side]): boolean => {
      const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
        timed,
        pieces,
        [under, theirs![1 - moving]!],
        second,
        side,
      );
      if (!read.success) return false;
      const [mine, asked] = read.value.map(({ at: { rotation } }) =>
        AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 }),
      );
      return (AutoMovieGeometryVector3.angleBetween(mine!, asked!) * 180) / Math.PI <= staging.staging.tolerance.angle;
    });
  }
}

/** Number of the body of a frame, -1 for the world and -2 for one that is made of others. */
function bodyOf(frame: IAutoMovieResolvedFrame): number {
  return frame.type === "derived" ? -2 : frame.body;
}

const EMPTY_STRETCHES: readonly { readonly from: number; readonly to: number }[] = [];
const EMPTY_NUMBERS: readonly number[] = [];

/** The second at which a frame that leaves or comes in this time has its height. */
function riseIn(
  { start, end }: IAutoMovieMotionInterval,
  edge: "begin" | "end",
): number {
  const rise: number = RISE_SHARE * (end - start);
  return edge === "end" ? start + rise : end - rise;
}

/** Share of the time between two contacts after which the height is reached. ASSUMED: by then an eased way has covered less than a sixth. */
const RISE_SHARE: number = 1 / 4;
