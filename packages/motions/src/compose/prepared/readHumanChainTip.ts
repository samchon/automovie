import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameHumanBone } from "./frameHumanBone";

/*
 * The tip of a chain's last bone: its children's origins' centroid (the
 * knuckles of a hand), or for a leaf the point along its own long axis as far
 * as its offset from its parent.
 */
export function readHumanChainTip(
  body: IAutoMovieMotionHumanBody,
  opening: IAutoMovieSkeletonPoseResolution.IReading,
  last: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  const children: readonly IAutoMovieBone[] = body.skeleton.bones.filter(
    (bone: IAutoMovieBone): boolean => bone.parent === last,
  );
  return children.length === 0
    ? AutoMovieEngineRigidTransform.point(frameHumanBone(opening, last), {
        x: 0,
        y: AutoMovieEngineVector3.length(
          body.bones[AutoMovieEngineBoneIndex[last]]!.rest.translation,
        ),
        z: 0,
      })
    : AutoMovieEngineVector3.mean(
        children.map(
          (bone: IAutoMovieBone): IAutoMovieVector3 =>
            frameHumanBone(opening, bone.bone).position,
        ),
      );
}
