import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IDatum } from "./IDatum";

export function prepareDatum({
  bone,
  point,
}: IAutoMovieMotionHumanBodyFitTypes.ITarget): IDatum {
  const index: number = AutoMovieCoreBoneIndex[bone];
  return {
    bone,
    world:
      point === undefined
        ? (bones) => ({ ...bones[index]!.worldPosition })
        : (bones) => {
            const pose: IAutoMovieResolvedBone = bones[index]!;
            return AutoMovieCoreVector3.add(
              pose.worldPosition,
              AutoMovieCoreQuaternion.rotateVector(pose.worldRotation, point),
            );
          },
  };
}
