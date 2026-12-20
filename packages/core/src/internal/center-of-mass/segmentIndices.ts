import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import type { IAutoMovieResolveCenterOfMass } from "@automovie/interface";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

/*
 * Each segment's bone's index, in the model's order.
 */
export function segmentIndices(
  model: IAutoMovieResolveCenterOfMass.IModel,
): readonly number[] {
  return model.segments.map(
    (segment: IAutoMovieResolveCenterOfMass.ISegment): number =>
      BONE_INDEX[segment.bone],
  );
}
