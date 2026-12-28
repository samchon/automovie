/**
 * A signed sum of authored quantities in one unit, read before clocks or poses.
 *
 * Terms and factors keep their written order. The result has the unit of the
 * field that names the sum. Scale factors carry no unit. When `QuantityT`
 * admits deferred staging numbers, every operand is evaluated once before
 * arithmetic and any missing operand withholds the sum with that operand's
 * finding.
 */
export interface IAutoMovieNumberSum<
  QuantityT = number,
> extends IAutoMovieNumberSum.IGroup<QuantityT> {
  /** The variant. */
  readonly type: "sum";

  /** Further dimensionless sums that scale the result in order. Absent or empty, no scaling. */
  readonly by?: readonly IAutoMovieNumberSum.IGroup<QuantityT>[];
}

export namespace IAutoMovieNumberSum {
  /** A sum, scaled as a whole before the optional choice of a heading. */
  export interface IGroup<QuantityT = number> {
    /**
     * Quantities in the same unit.
     *
     * @minItems 1
     */
    readonly terms: readonly ITerm<QuantityT>[];

    /** Scale after addition. Absent or empty, 1. */
    readonly factor?: QuantityT | readonly QuantityT[];

    /**
     * Integer power of the scaled sum before wrapping. Absent, 1. A negative
     * power requires a nonzero sum. A power of zero gives 1 after all operands
     * have been read. Each operand is read once regardless of the power.
     *
     * @type int32
     */
    readonly power?: number;

    /** Give the resulting heading in (-180, 180] degrees. Absent, keep the full value. */
    readonly wrap?: "degrees";
  }

  /** An authored quantity or the least or greatest of several quantities. */
  export interface ITerm<QuantityT = number> {
    /** The quantity before scaling. */
    readonly value: QuantityT | IExtremum<QuantityT>;

    /** Scale before addition. Absent or empty, 1. */
    readonly factor?: QuantityT | readonly QuantityT[];
  }

  /** An endpoint of a set of quantities in the same unit. */
  export interface IExtremum<QuantityT = number> {
    /** Which endpoint. */
    readonly type: "least" | "greatest";

    /**
     * The quantities to compare after each is scaled.
     *
     * @minItems 1
     */
    readonly terms: readonly [IScaled<QuantityT>, ...IScaled<QuantityT>[]];
  }

  /** One authored quantity and its scale. */
  export interface IScaled<QuantityT = number> {
    /** Value before scaling. */
    readonly value: QuantityT;

    /** Scale before comparison. Absent or empty, 1. */
    readonly factor?: QuantityT | readonly QuantityT[];
  }
}
