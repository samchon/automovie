import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { IQuadrupedStridePlanMoved } from "../quadruped-gait/IQuadrupedStridePlanMoved";
import type { IQuadrupedStridePlanPlan } from "../quadruped-gait/IQuadrupedStridePlanPlan";
import type { IQuadrupedStridePlanPreparedStride } from "../quadruped-gait/IQuadrupedStridePlanPreparedStride";
import type { IQuadrupedStridePlanStride } from "../quadruped-gait/IQuadrupedStridePlanStride";
import { spotEquineTakeoff } from "./spotEquineTakeoff";

import type { IEquineJumpRequest } from "./IEquineJumpRequest";
import type { IEquineJumpFlight } from "./IEquineJumpFlight";
import type { IEquineJumpTrial } from "./IEquineJumpTrial";
import type { IEquineJumpSpot } from "./IEquineJumpSpot";
import type { IEquineJumpCandidate } from "./IEquineJumpCandidate";
import { EQUINE_JUMP_GAP } from "./EQUINE_JUMP_GAP";
import { EQUINE_JUMP_FORE } from "./EQUINE_JUMP_FORE";

/**
 * Plan the flight: choose the takeoff stride and the hold that clear every
 * obstacle.
 * Parameter archetype: The source archetype name.
 * Parameter request: The admitted jump.
 * Parameter plan: The trajectory plan.
 * Parameter species: The ride's species.
 * Parameter trial: Assemble the ride with moved landings, without a hold or with
 * a flight's.
 * Returns: The flight.
 * When no canter stride on the leg can
 * take off before the obstacle and land within the leg at constant speed.
 */
export function planEquineJump(
  archetype: string,
  request: IEquineJumpRequest,
  planEquineJump: AutoMovieArchetypeTrajectory.IPlan,
  trial: (
    moved: readonly IQuadrupedStridePlanMoved[],
    flight: IEquineJumpFlight | undefined,
  ) => IEquineJumpTrial,
): IEquineJumpFlight {
  const first: IEquineJumpTrial = trial([], undefined);
  let best: IEquineJumpSpot | undefined;
  for (
    let n: number = 1;
    n + 2 <= first.strides.total &&
    first.strides.secondsAt(n) < planEquineJump.when(request.end);
    n++
  ) {
    const stride: IQuadrupedStridePlanPreparedStride = first.strides.strideOf(
      n,
    );
    if (
      !AutoMovieArchetypeQuadrupedGait.LEADED.includes(stride.gait) ||
      [n - 1, n + 1, n + 2].some((k: number): boolean => {
        const other: IQuadrupedStridePlanStride = first.strides.strideOf(k);
        return other.gait !== stride.gait || other.lead !== stride.lead;
      })
    )
      continue;
    const candidate: IEquineJumpCandidate | undefined = takeoff(first, n, stride);
    if (
      candidate === undefined ||
      planEquineJump.at(first.strides.secondsAt(candidate.approach)).distance <
        request.start
    )
      continue;
    const spot: IEquineJumpSpot | undefined = spotEquineTakeoff(
      request,
      planEquineJump,
      trial,
      candidate,
      stride.gait,
    );
    if (
      spot !== undefined &&
      (best === undefined || spot.seconds < best.seconds)
    )
      best = spot;
  }
  if (best === undefined || best.flight.hold.duration <= 0)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: `legs[${request.index}].equineFootwork`,
      value: request.obstacles,
      feasible: null,
      reason:
        "no canter stride on the leg takes off clear of the obstacle and lands within the leg at constant speed",
      fix: "Lengthen the approach at a constant canter and leave room to land.",
    });
  return best.flight;
}

/**
 * The takeoff stride's moved landings and event phases, when its order
 * permits a flight.
 */
function takeoff(
  trial: IEquineJumpTrial,
  n: number,
  stride: IQuadrupedStridePlanPreparedStride,
): IEquineJumpCandidate | undefined {
  const strides: IQuadrupedStridePlanPlan = trial.strides;
  const lead: AutoMovieArchetypeQuadrupedBody.Limb =
    stride.lead === "left" ? "leftFore" : "rightFore";
  const other: AutoMovieArchetypeQuadrupedBody.Limb =
    stride.lead === "left" ? "rightFore" : "leftFore";
  const start: number = strides.landing(lead, n);
  function next(limb: AutoMovieArchetypeQuadrupedBody.Limb): number {
    return strides.latest(limb, start) + 1;
  }
  const hinds: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = [
    "leftHind",
    "rightHind",
  ];
  const [leading, trailing]: readonly AutoMovieArchetypeQuadrupedBody.Limb[] =
    [...hinds].sort(
      (
        a: AutoMovieArchetypeQuadrupedBody.Limb,
        b: AutoMovieArchetypeQuadrupedBody.Limb,
      ): number => strides.landing(a, next(a)) - strides.landing(b, next(b)),
    );
  const first: number = strides.landing(leading!, next(leading!));
  const timing: AutoMovieArchetypeQuadrupedGait.ITiming = stride.timing(
    strides.secondsAt(first),
  );
  const takeoff: number = first + EQUINE_JUMP_GAP + (timing.hindDuty ?? timing.duty);
  const landing: number = takeoff + EQUINE_JUMP_FORE;
  if (landing >= strides.landing(lead, n + 1)) return undefined;
  return {
    moved: [
      { limb: trailing!, index: next(trailing!), phase: first + EQUINE_JUMP_GAP },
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
