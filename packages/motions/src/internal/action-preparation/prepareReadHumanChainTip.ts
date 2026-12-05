import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFrameHumanBone } from "./prepareFrameHumanBone";

/**
 * The tip of a chain's last bone: its children's origins' centroid (the
 * knuckles of a hand), or for a leaf the point along its own long axis as far
 * as its offset from its parent.
 */
export function prepareReadHumanChainTip(
  body: IAutoMovieMotionHumanBody,
  last: AutoMovieHumanoidBone,
): (bones: IAutoMovieSkeletonPoseResolution.IReading) => IAutoMovieVector3 {
  const children: readonly ((
    bones: IAutoMovieSkeletonPoseResolution.IReading,
  ) => IAutoMovieRigidTransform)[] = body.skeleton.bones
    .filter((bone: IAutoMovieBone): boolean => bone.parent === last)
    .map(({ bone }: IAutoMovieBone) => prepareFrameHumanBone(body, bone));
  if (children.length === 0) {
    const frame: (
      bones: IAutoMovieSkeletonPoseResolution.IReading,
    ) => IAutoMovieRigidTransform = prepareFrameHumanBone(body, last);
    const tip: IAutoMovieVector3 = {
      x: 0,
      y: AutoMovieEngineVector3.length(
        body.bones[AutoMovieEngineBoneIndex[last]]!.rest.translation,
      ),
      z: 0,
    };
    return (
      bones: IAutoMovieSkeletonPoseResolution.IReading,
    ): IAutoMovieVector3 =>
      AutoMovieEngineRigidTransform.preparePoint(frame(bones))(tip);
  }
  return (
    bones: IAutoMovieSkeletonPoseResolution.IReading,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.mean(
      children.map((frame): IAutoMovieVector3 => frame(bones).position),
    );
}
