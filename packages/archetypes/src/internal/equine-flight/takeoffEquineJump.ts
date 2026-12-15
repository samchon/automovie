import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import type { IQuadrupedStridePlanPlan } from "../quadruped-gait/IQuadrupedStridePlanPlan";
import type { IQuadrupedStridePlanPreparedStride } from "../quadruped-gait/IQuadrupedStridePlanPreparedStride";
import { EQUINE_JUMP_FORE } from "./EQUINE_JUMP_FORE";
import { EQUINE_JUMP_GAP } from "./EQUINE_JUMP_GAP";
import type { IEquineJumpCandidate } from "./IEquineJumpCandidate";

/**
 * The takeoff stride's moved landings and event phases, when its order
 * permits a flight.
 * @param strides The unheld trial's stride plan.
 * @param n The candidate takeoff stride's index.
 * @param stride That stride.
 * @returns The candidate, or undefined when the non-leading fore would land
 * at or after the leading fore's next landing.
 */
export function takeoffEquineJump(
  strides: IQuadrupedStridePlanPlan,
  n: number,
  stride: IQuadrupedStridePlanPreparedStride,
): IEquineJumpCandidate | undefined {
  const lead: AutoMovieArchetypeQuadrupedBody.Limb =
    stride.lead === "left" ? "leftFore" : "rightFore";
  const other: AutoMovieArchetypeQuadrupedBody.Limb =
    stride.lead === "left" ? "rightFore" : "leftFore";
  const start: number = strides.landing(lead, n);
  function next(limb: AutoMovieArchetypeQuadrupedBody.Limb): number {
    return strides.latest(limb, start) + 1;
  }
  const leftFirst: boolean =
    strides.landing("leftHind", next("leftHind")) <=
    strides.landing("rightHind", next("rightHind"));
  const leading: AutoMovieArchetypeQuadrupedBody.Limb = leftFirst
    ? "leftHind"
    : "rightHind";
  const trailing: AutoMovieArchetypeQuadrupedBody.Limb = leftFirst
    ? "rightHind"
    : "leftHind";
  const first: number = strides.landing(leading, next(leading));
  const timing: AutoMovieArchetypeQuadrupedGait.ITiming = stride.timing(
    strides.secondsAt(first),
  );
  const takeoff: number =
    first + EQUINE_JUMP_GAP + (timing.hindDuty ?? timing.duty);
  const landing: number = takeoff + EQUINE_JUMP_FORE;
  if (landing >= strides.landing(lead, n + 1)) return undefined;
  return {
    moved: [
      { limb: trailing, index: next(trailing), phase: first + EQUINE_JUMP_GAP },
      { limb: other, index: next(other), phase: landing },
    ],
    takeoff,
    landing,
    hold: takeoff + EQUINE_JUMP_FORE / 2,
    approach: strides.landing(lead, n - 1),
    recovery: strides.landing(lead, n + 2),
    push: first + EQUINE_JUMP_GAP,
    absorb: landing + timing.duty,
  };
}
