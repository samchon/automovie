import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** The convex hull of authored corners: a wedge, a blade or a tapered block. */
export interface IAutoMovieModelShapeConvex {
  /** Discriminator. */
  type: "convex";

  /**
   * Corners in the part's frame, metres, spanning a positive volume.
   *
   * @minItems 4
   */
  points: readonly IAutoMovieVector3[];
}
