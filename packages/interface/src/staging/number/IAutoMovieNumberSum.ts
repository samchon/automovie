/**
 * A signed sum of authored quantities in one unit, read before clocks or poses.
 *
 * Terms and factors keep their written order. The result has the unit of the
 * field that names the sum. Scale factors carry no unit.
 */
export interface IAutoMovieNumberSum extends IAutoMovieNumberSum.IGroup {
  /** The variant. */
  readonly type: "sum";

  /** Further dimensionless sums that scale the result in order. Absent or empty, no scaling. */
  readonly by?: readonly IAutoMovieNumberSum.IGroup[];
}

export namespace IAutoMovieNumberSum {
  /** A sum, scaled as a whole before the optional choice of a heading. */
  export interface IGroup {
    /**
     * Quantities in the same unit.
     *
     * @minItems 1
     */
    readonly terms: readonly ITerm[];

    /** Scale after addition. Absent or empty, 1. */
    readonly factor?: number | readonly number[];

    /** Give the resulting heading in (-180, 180] degrees. Absent, keep the full value. */
    readonly wrap?: "degrees";
  }

  /** An authored quantity or the least or greatest of several quantities. */
  export interface ITerm {
    /** The quantity before scaling. */
    readonly value: number | IExtremum;

    /** Scale before addition. Absent or empty, 1. */
    readonly factor?: number | readonly number[];
  }

  /** An endpoint of a set of quantities in the same unit. */
  export interface IExtremum {
    /** Which endpoint. */
    readonly type: "least" | "greatest";

    /**
     * The quantities to compare after each is scaled.
     *
     * @minItems 1
     */
    readonly terms: readonly [IScaled, ...IScaled[]];
  }

  /** One authored quantity and its scale. */
  export interface IScaled {
    /** Value before scaling. */
    readonly value: number;

    /** Scale before comparison. Absent or empty, 1. */
    readonly factor?: number | readonly number[];
  }
}
