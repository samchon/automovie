import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanArmOvershoot } from "../arm-trajectory/kinematics/prepareHumanArmOvershoot";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareArm as autoMovieMotionHumanAuditTanglePrepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { prepareWithin } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareWithin";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import type { IArmBones } from "./IArmBones";
import type { RoomTerms } from "./RoomTerms";
import { armBones } from "./armBones";
import { prepareHumanArmObstacles } from "./prepareHumanArmObstacles";
import { preparePosedHumanArmClearance } from "./preparePosedHumanArmClearance";

/**
 * Keep overshoot, its allowance read, tangle and its allowance read in original
 * order.
 */
export function prepareRoomTerms(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  others: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  forearmDepth?: number,
): RoomTerms {
  const { lower, hand }: IArmBones = armBones(side);
  // A face can cross another face between both sets of corner probes.
  // Use the same solid pairs as the display audit at interpolated keys,
  // reusing the placement and comparing depths in shoulder-turn degrees.
  const within: ReturnType<typeof prepareWithin> | undefined =
    forearmDepth === undefined ? undefined : prepareWithin(body.tangle, []);
  const count: number = body.tangle.parts.length;
  function involvesForearm(index: number): boolean {
    return body.tangle.parts[Math.floor(index / count)]!.bone === lower ||
      body.tangle.parts[index % count]!.bone === lower;
  }
  const lowerIndex: number = AutoMovieEngineBoneIndex[lower];
  const handIndex: number = AutoMovieEngineBoneIndex[hand];
  const posed: ReturnType<typeof preparePosedHumanArmClearance> =
    preparePosedHumanArmClearance(side);
  const obstacles: ReturnType<typeof prepareHumanArmObstacles> =
    prepareHumanArmObstacles(body, [side === "left" ? "right" : "left"]);
  const overshoot: ReturnType<typeof prepareHumanArmOvershoot> =
    prepareHumanArmOvershoot(body, side, others, false);
  const poseBonesOf: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  const tangle: ReturnType<typeof autoMovieMotionHumanAuditTanglePrepareArm> =
    autoMovieMotionHumanAuditTanglePrepareArm(body, side);
  return (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    baseline: IAutoMovieMotionHumanArmClearance.IBaseline,
  ): IAutoMovieMotionHumanArmClearance.IBaseline => {
    const bones: IAutoMovieResolvedBones = poseBonesOf(posed(pose, arm));
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] = place(bones);
    let excess: number = 0;
    if (within !== undefined && forearmDepth !== undefined)
      for (const { pair } of within(placed, [], involvesForearm))
        if (pair !== undefined)
          excess = Math.max(excess, pair.depth - forearmDepth);
    return {
      forearm: Math.max(
        (excess * 180) / (body.measure.upperArm * Math.PI),
        overshoot(obstacles(bones, placed))(
          bones[lowerIndex]!.worldPosition,
          bones[handIndex]!.worldPosition,
        ),
      ) - baseline.forearm,
      segments:
        tangle(bones, placed) - baseline.segments,
    };
  };
}
