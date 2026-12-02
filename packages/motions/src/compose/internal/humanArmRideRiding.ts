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
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";

/*
 * A site on a segment of another arm of the group, in that segment's own
 * frame where the base holds it: the point, the touched collider's outward
 * normal there and the hand's rotation.
 * Parameter body: The body.
 * Parameter side: The other arm.
 * Parameter bone: The bone of the segment touched.
 * Returns: The reader of the ride, without the other arm's index, at the base
 * pose the segment is read on, the site's world point and the hand's world
 * rotation on the site, free when absent.
 */
export function prepareHumanArmRideRiding(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  bone: AutoMovieHumanoidBone,
): (
  pose: IAutoMoviePose,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion | undefined,
) => Omit<NonNullable<HumanArmTrajectoryModel.ISite["on"]>, "arm"> {
  const owner: "upper" | "lower" | "hand" = bone.endsWith("UpperArm")
    ? "upper"
    : bone.endsWith("LowerArm")
      ? "lower"
      : "hand";
  const carried: AutoMovieHumanoidBone = `${side}${owner === "upper" ? "UpperArm" : owner === "lower" ? "LowerArm" : "Hand"}`;
  const place: number = AutoMovieEngineBoneIndex[carried];
  const requested: readonly AutoMovieHumanoidBone[] = [carried];
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  const placement: ReturnType<typeof prepareHumanCollidersPlaced> =
    prepareHumanCollidersPlaced(body, requested);
  return (
    pose: IAutoMoviePose,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion | undefined,
  ): Omit<NonNullable<HumanArmTrajectoryModel.ISite["on"]>, "arm"> => {
    const bones: IAutoMovieResolvedBones = read(pose);
    const by: IAutoMovieResolvedBone = bones[place]!;
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      by.worldRotation,
    );
    const segment: IAutoMovieMotionHumanColliders.IPlaced | undefined =
      placement(bones)[0];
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
  };
}
