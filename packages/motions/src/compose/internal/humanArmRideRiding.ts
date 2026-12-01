import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { HumanArmTrajectoryModel } from "../../posture/internal/HumanArmTrajectoryModel";
import { poseBones } from "../../posture/internal/poseBones";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";

/*
 * A site on a segment of another arm of the group, in that segment's own
 * frame where the base holds it: the point, the touched collider's outward
 * normal there and the hand's rotation.
 * Parameter body: The body.
 * Parameter pose: The base pose the segment is read on.
 * Parameter side: The other arm.
 * Parameter bone: The bone of the segment touched.
 * Parameter point: The site's world point.
 * Parameter rotation: The hand's world rotation on the site; free when absent.
 * Returns: The ride, without the other arm's index.
 */
export function humanArmRideRiding(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
  bone: AutoMovieHumanoidBone,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion | undefined,
): Omit<NonNullable<HumanArmTrajectoryModel.ISite["on"]>, "arm"> {
  const owner: "upper" | "lower" | "hand" = bone.endsWith("UpperArm")
    ? "upper"
    : bone.endsWith("LowerArm")
      ? "lower"
      : "hand";
  const carried: AutoMovieHumanoidBone = `${side}${owner === "upper" ? "UpperArm" : owner === "lower" ? "LowerArm" : "Hand"}`;
  const bones: IAutoMovieResolvedBones = poseBones(
    body,
    pose,
    [carried],
  );
  const by: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[carried]]!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    by.worldRotation,
  );
  const segment: IAutoMovieMotionHumanColliders.IPlaced | undefined =
    HumanColliderPlacement(body, bones).find(
      (s: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
        s.bone === by.bone,
    );
  let normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(point, by.worldPosition),
  );
  let least: number = Infinity;
  for (const shape of segment?.shapes ?? []) {
    const d: number = AutoMovieEnginePhysics.physicalShapeSegmentDistance(
      segment!.pose,
      shape,
      point,
      point,
    );
    if (d < least) {
      least = d;
      normal = AutoMovieEnginePhysics.physicalShapeNormal(
        segment!.pose,
        shape,
        point,
        normal,
      );
    }
  }
  return {
    owner,
    point: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, by.worldPosition),
    ),
    normal: AutoMovieEngineQuaternion.rotateVector(inverse, normal),
    ...(rotation === undefined
      ? {}
      : { rotation: AutoMovieEngineQuaternion.multiply(inverse, rotation) }),
  };
}
