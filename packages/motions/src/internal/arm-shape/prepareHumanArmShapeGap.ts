import { AutoMovieCorePhysics } from "@automovie/core";
import type {
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/**
 * Bind one obstacle's geometry before reading its world poses.
 * An invalid shape reports its error only when the segment is queried.
 */
export function prepareHumanArmShapeGap(
  shape: IAutoMoviePhysicalShape,
): ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance> {
  try {
    return AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape);
  } catch (error) {
    return (): AutoMovieCorePhysics.SegmentDistance => (): never => {
      throw error;
    };
  }
}
