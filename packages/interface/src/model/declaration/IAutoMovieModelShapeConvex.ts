import type { IAutoMovieModelPoint } from "./IAutoMovieModelPoint";

/** The convex hull of authored corners: a wedge, a blade or a tapered block. */
export interface IAutoMovieModelShapeConvex {
  /** Discriminator. */
  type: "convex";

  /**
   * Corners, metres, spanning a positive volume.
   *
   * @minItems 4
   */
  points: readonly IAutoMovieModelPoint[];
}
