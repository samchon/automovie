import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** The straight part of a limb, where both its edges bound it. */
export interface IModelLimb {
  /**
   * Its middle in the part's frame, halfway through the depth: `+X` along its
   * centre line toward the greater coordinate.
   */
  readonly frame: IAutoMovieRigidTransform;

  /** Length of its centre line, metres. */
  readonly length: number;

  /**
   * Diameter a hand wraps, metres: that of the circle whose perimeter is the mean
   * section's. A grip that pinches two sides takes the distance between them
   * instead.
   */
  readonly aperture: number;
}
