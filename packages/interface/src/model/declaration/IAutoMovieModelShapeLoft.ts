import type { IAutoMovieModelPoint } from "./IAutoMovieModelPoint";
import type { IAutoMovieModelRoundSection } from "./IAutoMovieModelRoundSection";

/**
 * A solid or a wall through authored sections: a tapered beam, a blade, a boat's
 * hull, a helmet, a moulded seat.
 *
 * Without `inner`, the hull of every two neighbouring sections is one convex cell. A
 * section with a recess, such as a blade with a fuller, or one with `holes` is split into
 * convex cells that keep both open. With `inner`, matching outer and inner
 * quads identify one logical patch, in section then point order. A warped patch is cut
 * into prisms or tetrahedra that meet those of its neighbours, so its hull never stands
 * for it. A stretch or patch without a volume, and a patch that passes through itself, is
 * an error and is left out.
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
   * Openings from the first section to the last, in place of `inner`: the eye of an axe, the
   * bores of a block. Each is as many sections as `outer`, with equal point counts among
   * themselves, and lies in the plane of the outer one, inside it and apart from the others.
   */
  holes?: readonly (readonly IAutoMovieModelShapeLoft.Section[])[];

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
