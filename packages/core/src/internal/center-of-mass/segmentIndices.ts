import type { IAutoMovieResolveCenterOfMass } from "@automovie/interface";

import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";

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
