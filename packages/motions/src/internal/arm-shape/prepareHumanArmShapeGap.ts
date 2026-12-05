import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

/**
 * A segment's signed distance to one shape of a frame, metres, negative
 * inside; a point is a segment of one end twice.
 * Parameter at: The frame.
 * Parameter shape: The shape's index, with unchanged pose and shape geometry.
 * Returns: The reader of the distance at the segment's ends, world metres.
 */
export function prepareHumanArmShapeGap(
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
  shape: number,
): AutoMovieEnginePhysics.ISegmentDistance {
  const s: IAutoMovieMotionHumanArmGeometry.IShape = at.shapes[shape]!;
  try {
    return AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(s.shape)(
      s.pose,
    );
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
