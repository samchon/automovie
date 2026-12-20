import type { IAutoMovieModelPoint } from "./IAutoMovieModelPoint";
import type { IAutoMovieModelRoundSection } from "./IAutoMovieModelRoundSection";

/**
 * A solid or a wall through authored sections: a tapered beam, a blade, a boat's
 * hull, a helmet, a moulded seat.
 *
 * Without `inner`, the sections are convex outlines and the hull of every two
 * neighbours is one convex cell. With `inner`, matching outer and inner
 * quads identify one logical patch, in section then point order. A warped
 * interface requires identical shared triangles on both sides. Refuse
 * inverted, overlapping, nonconforming or unverified volume cells. Never
 * substitute the hull of a twisted patch for its occupied volume.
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
