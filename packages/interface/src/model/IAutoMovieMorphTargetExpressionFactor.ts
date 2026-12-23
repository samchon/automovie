import type { IAutoMovieDrivenCurve } from "../core/IAutoMovieDrivenCurve";

/**
 * A factor of a morph target's weight that follows the weight an expression
 * gives another target.
 *
 * Two expressions made for a face alone can close too little or cross when they
 * act together. A target driven by the product of their weights corrects the
 * mixture and leaves each of them as it was.
 */
export interface IAutoMovieMorphTargetExpressionFactor {
  /** Reads the weight of an undriven target. */
  type: "expression";

  /**
   * Exact name of an undriven target of the model, whose weight an expression
   * writes. A target that no expression writes this frame reads zero, and so
   * does a channel that turned a joint instead.
   *
   * @minLength 1
   */
  target: string;

  /** Map from that target's weight to the factor, holding its end outputs. */
  curve: IAutoMovieDrivenCurve;
}
