import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A primitive in its own axes: volume, centroid and central principal inertia
 * per unit mass.
 */
export interface IPrimitiveMassArchetype {
  /**
   * Volume, cubic metres.
   */
  volume: number;

  /**
   * Centroid in the primitive's coordinates, metres.
   */
  centroid: IAutoMovieVector3;

  /**
   * Central moments about the primitive's axes per unit mass, square metres.
   */
  unit: IAutoMovieVector3;
}
