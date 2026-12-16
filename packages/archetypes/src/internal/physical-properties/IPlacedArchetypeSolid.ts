import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A part as a solid in the model: its weight share, centre, axes and central
 * inertia per unit mass.
 */
export interface IPlacedArchetypeSolid {
  /** Optional destination for the rounded mass in kilograms. */
  entry: [string, number] | undefined;

  /**
   * Explicit share or volume times relative density.
   */
  share: number;

  /**
   * Centroid in the model's space, metres.
   */
  centre: IAutoMovieVector3;

  /**
   * The primitive's X, Y and Z axes in the model's space.
   */
  axes: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

  /**
   * Central moments about those axes per unit mass, square metres.
   */
  unit: IAutoMovieVector3;
}
