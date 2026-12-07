import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IDatum } from "./IDatum";

export function prepareDatum({
  bone,
  point,
}: IAutoMovieMotionHumanBodyFitTypes.ITarget): IDatum {
  const index: number = AutoMovieEngineBoneIndex[bone];
  return {
    bone,
    world:
      point === undefined
        ? (bones) => ({ ...bones[index]!.worldPosition })
        : (bones) => {
            const pose: IAutoMovieResolvedBone = bones[index]!;
            return AutoMovieEngineVector3.add(
              pose.worldPosition,
              AutoMovieEngineQuaternion.rotateVector(pose.worldRotation, point),
            );
          },
  };
}
