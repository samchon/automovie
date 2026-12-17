import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A solid or a wall through authored sections: a tapered beam, a blade, a boat's
 * hull, a helmet, a moulded seat.
 *
 * Without `inner`, the sections are convex outlines and the hull of every two
 * neighbours is one convex cell. With `inner`, every square between two
 * neighbouring outer points on two neighbouring sections, and its inner
 * counterpart, bound one convex cell, in order of sections and then of points.
 */
export interface IAutoMovieModelShapeLoft {
  /** Discriminator. */
  type: "loft";

  /**
   * Outer sections from one end to the other in the part's frame, metres, with
   * equal point counts.
   *
   * @minItems 2
   */
  outer: readonly (readonly IAutoMovieVector3[])[];

  /** Inner sections of a wall, matching `outer` point for point. */
  inner?: readonly (readonly IAutoMovieVector3[])[];

  /**
   * Joins each wall section's last point to its first; open when absent. A solid
   * section is always closed.
   */
  closed?: boolean;
}
