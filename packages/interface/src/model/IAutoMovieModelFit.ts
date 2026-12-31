import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Which parts of a model may lie in one another as it is built and with each of its
 * joints at an end of its range, such as a pin in its bushing or a leg let into a seat.
 *
 * Two parts that overlap where no fit names both, or deeper than each fit that names them
 * states, are drawn as they stand, and a finding names them. Parts that only touch need none.
 */
export interface IAutoMovieModelFit {
  /** The parts, at least two. Any two of them may overlap. */
  readonly parts: readonly string[];

  /**
   * The greatest depth to which one lies in another, metres, where a deeper overlap would be
   * a fault that is seen. After placement, absence means that the parts are joined
   * without a limit on their overlap.
   *
   * @minimum 0
   */
  readonly depth?: number;
}

/** How the assembly determines the permitted overlap. */
export namespace IAutoMovieModelFit {
  /** A fit before the model has placed its parts at rest. */
  export interface IDeclared extends IAutoMovieModelFit {
    /**
     * Measure the depth at rest along this nonzero direction in the
     * first part's axes, pointing toward the second part. Name exactly
     * two parts and omit `depth`.
     *
     * Two parts of the same repeat pair by copy index. With just one
     * repeated name, pair every copy with the other named part. An
     * explicit copy name denotes one part. For unrelated repeats, name
     * the copies to pair explicitly. An empty repeat yields no fit.
     *
     * Measure each pair separately in the first member's placed frame.
     * Project both solids onto the unit direction in their placed frames.
     * The depth in metres is the first solid's greatest projection minus
     * the second's least, or zero when separated. The same depth applies
     * as the joints move. Without `contact`, the stated `depth` applies.
     */
    readonly contact?: IAutoMovieVector3;
  }
}
