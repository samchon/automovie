import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Place the collider in its carrying segment's world frame.
 * Parameter collider: The collider in segment-local coordinates.
 * Returns: The reader of the collider's world pose at the arm placed.
 */
export function prepareHumanArmColliderPose(
  collider: IAutoMovieMotionHumanArmGeometry.IFrameCollider,
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
) => IAutoMovieMotionHumanColliders.IPlaced["pose"] {
  const { owner, pose }: IAutoMovieMotionHumanArmGeometry.IFrameCollider =
    collider;
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): IAutoMovieMotionHumanColliders.IPlaced["pose"] => {
    const o: IAutoMovieVector3 =
      owner === "upper"
        ? placed.shoulder
        : owner === "lower"
          ? placed.elbow
          : placed.wrist;
    const w: IAutoMovieQuaternion =
      owner === "upper"
        ? placed.upper
        : owner === "lower"
          ? placed.lower
          : placed.hand;
    return {
      ...pose,
      position: AutoMovieEngineVector3.add(
        o,
        AutoMovieEngineQuaternion.rotateVector(w, pose.position),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(w, pose.rotation),
    };
  };
}
