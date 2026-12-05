import { AutoMovieEngineMotionHydrodynamics, AutoMovieEngineBoneIndex, AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanWater, IAutoMovieResolvedBones, IAutoMovieVector3, IAutoMovieResolvedBone } from "@automovie/interface";

import type { ISegment } from "./ISegment";

/** Bind each authored bone and its water geometry once. */
export function prepareSegments(
  body: IAutoMovieMotionHumanBody,
  water: IAutoMovieMotionHumanWater,
): readonly ISegment[] {
  const segments: ISegment[] = [];
  const { surface, density } = water;
  for (const [i, segment] of body.profile.segments.entries()) {
    const volume: number = AutoMovieEngineMotionHydrodynamics.volume(segment);
    if (volume <= 0) continue;
    const { bone, point } = body.massModel.segments[i]!;
    const slot: number = AutoMovieEngineBoneIndex[bone];
    segments.push({
      volume,
      centreAt: (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
        const posed: IAutoMovieResolvedBone = bones[slot]!;
        return AutoMovieEngineVector3.add(
          posed.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(posed.worldRotation, point),
        );
      },
      resolve: AutoMovieEngineMotionHydrodynamics.prepareResolve({
        volume,
        surface,
        density,
      }),
    });
  }
  return segments;
}
