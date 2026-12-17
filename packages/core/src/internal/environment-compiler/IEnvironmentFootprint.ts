import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/**
 * The plan of an entry at its lowest floor, walls included.
 *
 * A plan point's `x` is the frame's `X` and its `y` is the frame's `Z`, so
 * Core's planar geometry reads plans as they are.
 */
export interface IEnvironmentFootprint {
  /** Height of that floor, metres. */
  readonly floor: number;

  /**
   * Outer rings of its separate parts, counterclockwise as planar points. They
   * enclose the ground that the entry stands on, courtyards included.
   */
  readonly rings: readonly (readonly IAutoMoviePlanarPoint[])[];
}
