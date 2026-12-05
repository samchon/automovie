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
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { RoomTerms } from "./RoomTerms";
import type { IArmBones } from "./IArmBones";
import { armBones } from "./armBones";
import { preparePosedHumanArmClearance } from "./preparePosedHumanArmClearance";
import { prepareHumanArmObstacles } from "./prepareHumanArmObstacles";
import { prepareArm as autoMovieMotionHumanAuditTanglePrepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";

/**
 * Keep overshoot, its allowance read, tangle and its allowance read in original
 * order.
 */
export function prepareRoomTerms(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  others: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): RoomTerms {
  const { lower, hand }: IArmBones = armBones(side);
  const lowerIndex: number = AutoMovieEngineBoneIndex[lower];
  const handIndex: number = AutoMovieEngineBoneIndex[hand];
  const posed: ReturnType<typeof preparePosedHumanArmClearance> =
    preparePosedHumanArmClearance(side);
  const obstacles: ReturnType<typeof prepareHumanArmObstacles> =
    prepareHumanArmObstacles(body, [
      side === "left" ? "right" : "left",
    ]);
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
    return {
      forearm:
        overshoot(obstacles(bones, placed))(
          bones[lowerIndex]!.worldPosition,
          bones[handIndex]!.worldPosition,
        ) - baseline.forearm,
      segments:
        tangle(bones, placed) - baseline.segments,
    };
  };
}
