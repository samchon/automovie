import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/**
 * Bind one obstacle's geometry before reading its world poses.
 * An invalid shape reports its error only when the segment is queried.
 */
export function prepareHumanArmShapeGap(
  shape: IAutoMoviePhysicalShape,
): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance> {
  try {
    return AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape);
  } catch (error) {
    return (): AutoMovieEnginePhysics.SegmentDistance => (): never => {
      throw error;
    };
  }
}
