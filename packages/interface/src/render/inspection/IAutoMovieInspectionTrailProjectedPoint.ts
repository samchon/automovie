import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** A point with finite normalized device coordinates. */
export interface IAutoMovieInspectionTrailProjectedPoint {
  /**
   * Whether the placed point is inside the image, outside it or depth
   * clipped.
   */
  readonly status: "in-frame" | "outside" | "depth-clipped";

  /**
   * Coordinates in the sample's own delivery camera's normalized device
   * space.
   */
  readonly ndc: IAutoMovieVector3;
}
