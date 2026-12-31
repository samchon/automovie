/**
 * Evaluate ground height in metres at a world XZ point.
 *
 * World terrain and scene surfaces share this rule. Use the containing surface
 * to check footprint membership and walkability before a bounded query.
 */
export type IAutoMovieHeightRule = IHeightRuleFields<
  | IAutoMovieHeightRule.IConstant
  | IAutoMovieHeightRule.IPlane
  | IAutoMovieHeightRule.IHeightfield
  | IAutoMovieHeightRule.IGraded
>;

/** The variants selected by the height rule's `kind` field. */
export namespace IAutoMovieHeightRule {
  /** Return the same world Y value at every point. */
  export interface IConstant {
    /** Selects constant evaluation. */
    kind: "constant";

    /** Finite world Y in metres. */
    value: number;
  }

  /**
   * Evaluate `originHeight + slopeX * x + slopeZ * z` in world coordinates. Use
   * a query range where the products and sum are representable in binary64.
   */
  export interface IPlane {
    /** Selects planar evaluation. */
    kind: "plane";

    /** Finite world Y at X = 0 and Z = 0, in metres. */
    originHeight: number;

    /** Finite rise in metres per metre of positive X travel. */
    slopeX: number;

    /** Finite rise in metres per metre of positive Z travel. */
    slopeZ: number;
  }

  /**
   * Read stored heights on a regular world XZ lattice.
   *
   * The reader returns stored heights at lattice knots and bilinearly
   * interpolates between them. Queries beyond the lattice clamp to its edge.
   * Cover the intended footprint with the lattice to avoid clamping inside it.
   * Choose an origin and spacing that give distinct finite knot coordinates in
   * binary64. Engine world heightfield construction checks these conditions
   * when baking a callback into the stored samples.
   */
  export interface IHeightfield {
    /** Selects sampled height evaluation. */
    kind: "heightfield";

    /** Finite world X of column zero, in metres. */
    originX: number;

    /** Finite world Z of row zero, in metres. */
    originZ: number;

    /** Finite spacing along positive X in metres, greater than zero. */
    spacingX: number;

    /** Finite spacing along positive Z in metres, greater than zero. */
    spacingZ: number;

    /**
     * Number of columns along positive X, a safe integer of at least two.
     *
     * @minimum 2
     * @type int64
     * @maximum 9007199254740991
     */
    columns: number;

    /**
     * Number of rows along positive Z, a safe integer of at least two.
     *
     * @minimum 2
     * @type int64
     * @maximum 9007199254740991
     */
    rows: number;

    /**
     * Finite world Y samples in metres, with exactly `columns * rows` entries.
     * The sample at column X and row Z is `samples[Z * columns + X]`.
     */
    samples: number[];
  }

  /**
   * Evaluate a relief cut and filled around level or evenly sloping beds.
   *
   * Before border blending a bed keeps its own height. Away from every bed the ground climbs or falls
   * from them at their rates until it meets the relief: the lowest cut where the
   * relief is higher, the highest fill where it is lower.
   */
  export interface IGraded {
    /** Selects graded evaluation. */
    kind: "graded";

    /** The world rectangle that the ground covers. */
    extent: IExtent;

    /** The ground before any grading. */
    relief: IPlane | INoise | IShaped;

    /** The graded beds. Two of them never ask for different heights. */
    beds: IBed[];

    /**
     * World-space edge profiles blended as one set of shaped lines after
     * relief, noise and beds. The first exact hit in declaration order wins.
     * Outside their falloff widths, or when omitted or empty, grading stands.
     */
    readonly borderBlends?: readonly IShapedLine[];

    /**
     * Greatest height in metres between this rule and a mesh drawn from it.
     *
     * @exclusiveMinimum 0
     */
    tolerance: number;
  }

  /** A world XZ rectangle, which may be turned about its first corner. */
  export interface IExtent {
    /** World X of its first corner, metres. */
    x: number;

    /** World Z of its first corner, metres. */
    z: number;

    /**
     * Unit direction of the width. The depth lies a quarter turn from it, as `+Z` from
     * `+X`. `+X` when absent.
     */
    along?: IBedCorner;

    /**
     * Size along the width, metres.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * Size along the depth, metres.
     *
     * @exclusiveMinimum 0
     */
    depth: number;
  }

  /**
   * Evaluate fractal gradient noise about a mean height. The first octave's
   * lattice starts at the origin, and every further octave halves its cells.
   */
  export interface INoise {
    /** Selects noise evaluation. */
    kind: "noise";

    /** Sixteen hexadecimal digits that choose the noise. */
    seed: string;

    /** World X of the lattice's origin, metres. */
    originX: number;

    /** World Z of the lattice's origin, metres. */
    originZ: number;

    /** Unit direction of the lattice's rows, `+X` when absent. */
    along?: IBedCorner;

    /** Mean world Y, metres. */
    mean: number;

    /** Greatest deviation from the mean, metres. */
    amplitude: number;

    /**
     * Cell of the first octave, metres.
     *
     * @exclusiveMinimum 0
     */
    wavelength: number;

    /**
     * Number of octaves.
     *
     * @type uint32
     * @minimum 1
     */
    octaves: number;

    /**
     * Amplitude of each octave over the one before it.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    roughness: number;
  }

  /** A convex level or evenly sloping piece of graded ground. */
  export interface IBed {
    /**
     * World corners of a convex polygon, in order.
     *
     * @minItems 3
     */
    polygon: IBedCorner[];

    /** Its height. Its slope is less than `cut` and `fill`. */
    height: IPlane;

    /**
     * Width around a level bed that keeps its height, metres; 0 for a sloping
     * one.
     *
     * @minimum 0
     */
    margin: number;

    /**
     * Climb away from the bed for each metre where the relief is higher.
     *
     * @exclusiveMinimum 0
     */
    cut: number;

    /**
     * Fall away from the bed for each metre where the relief is lower.
     *
     * @exclusiveMinimum 0
     */
    fill: number;
  }

  /** One world-space height line shaping a ridge, rim, cone or profile. */
  export interface IShapedLine {
    /** Ordered world XZ vertices, metres. */
    readonly points: readonly IBedCorner[];
    /** Target world Y elevation at each vertex (same length as {@link points}), metres. */
    readonly heights: readonly number[];
    /** Closes the last vertex back to the first when `true`. */
    readonly closed?: boolean;
    /** Horizontal blend distance from the line into surrounding relief, metres. */
    readonly falloffWidth: number;
  }

  /** World-space regular grid of target elevations. */
  export interface IShapedGrid {
    readonly originX: number;
    readonly originZ: number;
    readonly along?: IBedCorner;
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
    readonly cols: number;
    readonly rows: number;
    readonly heights: readonly number[];
  }

  /** Authored relief combining a base plane, optional height lines/grid and optional noise in stated order. */
  export interface IShaped {
    readonly kind: "shaped";
    readonly base: IPlane;
    readonly lines?: readonly IShapedLine[];
    readonly grid?: IShapedGrid;
    readonly noise?: INoise;
    readonly order: "shapes-then-noise" | "noise-then-shapes";
  }

  /** A corner of a bed. */
  export interface IBedCorner {
    /** World X, metres. */
    x: number;

    /** World Z, metres. */
    z: number;
  }
}

// Preserve assignment of each public variant to an unknown-valued dictionary.
type IHeightRuleFields<Rule> = { [Key in keyof Rule]: Rule[Key] };
