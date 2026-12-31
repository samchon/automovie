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

  /**
   * Select and order corresponding sections and knots after binding
   * their dimensions. Apply the same selection to the outer wall, inner
   * wall and holes before adding curves. Omit to keep the declared order.
   */
  order?: IAutoMovieModelShapeLoft.IOrder;

  /**
   * Quarter ellipses between sections. Each applies to every outline of
   * the interval, including the inner wall and holes. Unlisted intervals
   * join their sections directly.
   */
  curves?: readonly IAutoMovieModelShapeLoft.ICurve[];

  /** Inner sections of a wall, matching `outer` point for point. */
  inner?: readonly IAutoMovieModelShapeLoft.Section[];

  /**
   * Solid floor of a closed hollow wall, in metres from its first section
   * towards its last. Leave a positive cavity. Omit for an open bottom.
   *
   * @exclusiveMinimum 0
   */
  readonly floorThickness?: number;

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
  /**
   * For each stated list, discard disabled entries, sort the rest by
   * increasing position and retain the first declared entry at each
   * equal position. An absent list keeps every entry in its given order.
   */
  export interface IOrder {
    /**
     * One key per declared section. Retain at least two sections.
     * Curve indices refer to the resulting list.
     *
     * @minItems 2
     */
    readonly sections?: readonly IKey[];

    /**
     * One key per knot, in the same order for every section. Use only
     * with explicit point lists of equal length. Retain at least three
     * knots. Each retained knot joins its counterpart on the next section.
     *
     * @minItems 3
     */
    readonly knots?: readonly IKey[];
  }

  /** A position in the order, independent of the coordinates of its points. */
  export interface IKey {
    /** Unitless position. Equal positions denote the same entry. */
    readonly at: number;

    /**
     * A unitless comparison may give zero to omit the entry or one to
     * keep it. Defaults to one.
     *
     * @type uint32
     * @maximum 1
     */
    readonly enabled?: number;
  }

  /** Extra sections through one interval along a coordinate axis. */
  export interface ICurve {
    /** Zero-based index of the preceding section. Name each interval at most once. */
    readonly after: number;
    /** Station coordinate of each point. */
    readonly axis: "x" | "y" | "z";
    /**
     * End tangent to the station axis. At equal angle steps from 0 to 90
     * degrees, interpolate the axial coordinate by sine and the other two
     * by one minus cosine for start. Exchange the fractions for end.
     */
    readonly quarter: "start" | "end";
    /** Whole steps in the interval, at least two. */
    readonly segments: number;
  }

  /** A section by its points in order, or as a regular polygon. */
  export type Section =
    | readonly IAutoMovieModelPoint[]
    | IAutoMovieModelRoundSection;
}
