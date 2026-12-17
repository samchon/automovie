import type { IAutoMovieModelPoint } from "./IAutoMovieModelPoint";
import type { IAutoMovieModelRoundSection } from "./IAutoMovieModelRoundSection";

/**
 * A solid or a wall through authored sections: a tapered beam, a blade, a boat's
 * hull, a helmet, a moulded seat.
 *
 * Without `inner`, the sections are convex outlines and the hull of every two
 * neighbours is one convex cell. With `inner`, every square between two
 * neighbouring outer points on two neighbouring sections, and its inner
 * counterpart, bound one convex cell, in order of sections and then of points.
 *
 * State a wall whose four sides between neighbouring points are flat. A cell
 * with a twisted side takes in the hull of its corners and reaches into its
 * neighbour.
 */
export interface IAutoMovieModelShapeLoft {
  /** Discriminator. */
  type: "loft";

  /**
   * Outer sections from one end to the other, metres, with equal point counts.
   *
   * @minItems 2
   */
  outer: readonly IAutoMovieModelShapeLoft.Section[];

  /** Inner sections of a wall, matching `outer` point for point. */
  inner?: readonly IAutoMovieModelShapeLoft.Section[];

  /**
   * Joins each wall section's last point to its first; open when absent. A solid
   * section is always closed.
   */
  closed?: boolean;
}
export namespace IAutoMovieModelShapeLoft {
  /** A section by its points in order, or as a regular polygon. */
  export type Section =
    | readonly IAutoMovieModelPoint[]
    | IAutoMovieModelRoundSection;
}
