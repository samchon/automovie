import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBendLower,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRefusalRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BEND_LOWER_REACH } from "../../internal/arm-placement/BEND_LOWER_REACH";
import type { BendLowerWristAt } from "../../internal/bend-lowering/BendLowerWristAt";
import { HUMAN_TRUNK_POSE_HIP_FLEXION } from "../../internal/trunk-pose/HUMAN_TRUNK_POSE_HIP_FLEXION";
import { prepareBendLowerLower } from "../../internal/bend-lowering/prepareBendLowerLower";
import { prepareHumanTrunkResolve } from "../../internal/trunk-pose/prepareHumanTrunkResolve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";

/*
 * The least trunk pitch that brings the shoulder within reach of the target
 * under a strategy, over 0 to `DEEPEST` degrees of inclination: the first of
 * every `SCAN` degrees that reaches, refined by bisection from the one before.
 * Parameter body: The body.
 * Parameter posture: The standing posture.
 * Parameter target: The target.
 * Parameter side: The hand.
 * Parameter strategy: The strategy.
 * Parameter lean: The balance shift per unit sine of the inclination, metres.
 * Parameter reach: How near the shoulder must come to the target, metres;
 * `BEND_LOWER_REACH` of the arm plus the palm's offset when absent, a palm
 * laid on the target.
 * Returns: Degrees.
 * When even `DEEPEST` degrees leaves the target out of
 * reach, with the lowest height the hand reaches above the target's floor
 * point over the inclinations tried as the feasible range, or none when the
 * point lies beyond the arm's reach across the floor at all of them.
 */
export function prepareBendLowerPitch(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  strategy: IAutoMovieMotionHumanBendLower.ISolved["strategy"],
): (
  posture: IAutoMovieMotionHumanPosture,
  target: IAutoMovieVector3,
  lean: number,
  reach?: number,
  wristAt?: BendLowerWristAt,
  lateral?: number,
) => number {
  const name: AutoMovieHumanoidBone = `${side}UpperArm`;
  const shoulderAt: ReturnType<typeof prepareHumanTrunkResolve> =
    prepareHumanTrunkResolve(body, [name]);
  const shoulderIndex: number = AutoMovieEngineBoneIndex[name];
  const lowerAt: ReturnType<typeof prepareBendLowerLower> =
    prepareBendLowerLower(body, strategy);
  // The palm's reach, read only for a caller that gives none.
  const palmed: number =
    BEND_LOWER_REACH * (body.measure.upperArm + body.measure.forearm) +
    AutoMovieEngineVector3.length(
      HumanHand.prepareOffset(body, side, "palm")().point,
    );
  return (
    posture: IAutoMovieMotionHumanPosture,
    target: IAutoMovieVector3,
    lean: number,
    reach: number = palmed,
    wristAt?: BendLowerWristAt,
    lateral: number = 0,
  ): number => {
  // What the inclination `deg` leaves between the shoulder and the wrist, and
  // the height the hand reaches there when it can reach across.
    function read(deg: number): { gap: number; floor: number } {
      const lowered: IAutoMovieMotionHumanPosture = lowerAt(
        posture,
        deg,
        1,
        lean * Math.sin((deg * Math.PI) / 180),
        lateral,
      );
      const shoulder: IAutoMovieVector3 =
      shoulderAt(lowered)[shoulderIndex]!.worldPosition;
      const point: IAutoMovieVector3 =
      wristAt === undefined ? target : wristAt(lowered);
      const across: number = Math.hypot(
        point.x - shoulder.x,
        point.z - shoulder.z,
      );
      return {
      gap: AutoMovieEngineVector3.distance(point, shoulder) - reach,
      floor:
        across <= reach
          ? shoulder.y - Math.sqrt(reach * reach - across * across)
          : Infinity,
    };
    }
    const first: { gap: number; floor: number } = read(0);
    if (first.gap <= 0) return 0;
    let lowest: number = first.floor;
    let hi: number = SCAN;
    while (hi <= DEEPEST) {
      const scanned: { gap: number; floor: number } = read(hi);
      lowest = Math.min(lowest, scanned.floor);
      if (scanned.gap <= 0) break;
      hi += SCAN;
    }
    if (hi > DEEPEST) {
      const feasible: IAutoMovieMotionHumanRefusalRange = {
        kind: "range",
        minimum: lowest,
        maximum: null,
        unit: "m",
      };
      throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: target.y,
      ...(lowest === Infinity ? {} : { feasible }),
      reason:
        lowest === Infinity
          ? `A ${strategy} cannot bring the hand over a point ${target.y.toFixed(3)} m high there: it lies beyond the arm's reach across the floor at every inclination`
          : `A ${strategy} cannot bring the hand down to a point ${target.y.toFixed(3)} m high there; the lowest it reaches there is ${lowest.toFixed(3)} m`,
      fix: "step closer to the target, or choose a deeper strategy",
    });
    }
    let lo: number = hi - SCAN;
    for (let i: number = 0; i < 30; i++) {
      const mid: number = (lo + hi) / 2;
      if (read(mid).gap > 0) lo = mid;
      else hi = mid;
    }
    return hi;
  };
}

/*
 * The step of the inclination scan `pitch` closes the reach on, degrees
 * (provisional: fine enough that the gap, which turns once over the range,
 * cannot close and open again between two steps).
 */
const SCAN: number = 5;

/*
 * The deepest trunk inclination `pitch` searches, degrees: all the pelvis can
 * tilt before the hip passes its flexion (`HUMAN_TRUNK_POSE_HIP_FLEXION`) plus the 40
 * degrees of lumbar flexion at full forward bending (Esola et al. 1996, Spine
 * 21:71), the most a standing trunk inclines.
 */
const DEEPEST: number = HUMAN_TRUNK_POSE_HIP_FLEXION + 40;
