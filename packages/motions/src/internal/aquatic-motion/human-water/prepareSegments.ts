import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMotionHydrodynamics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWater,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISegment } from "./ISegment";

/** Bind each authored bone and its water geometry once. */
export function prepareSegments(
  body: IAutoMovieMotionHumanBody,
  water: IAutoMovieMotionHumanWater,
): readonly ISegment[] {
  const segments: ISegment[] = [];
  const { surface, density } = water;
  for (const [i, segment] of body.profile.segments.entries()) {
    const volume: number = AutoMovieCoreMotionHydrodynamics.volume(segment);
    if (volume <= 0) continue;
    const { bone, point } = body.massModel.segments[i]!;
    const slot: number = AutoMovieCoreBoneIndex[bone];
    segments.push({
      volume,
      centreAt: (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
        const posed: IAutoMovieResolvedBone = bones[slot]!;
        return AutoMovieCoreVector3.add(
          posed.worldPosition,
          AutoMovieCoreQuaternion.rotateVector(posed.worldRotation, point),
        );
      },
      resolve: AutoMovieCoreMotionHydrodynamics.prepareResolve({
        volume,
        surface,
        density,
      }),
    });
  }
  return segments;
}
