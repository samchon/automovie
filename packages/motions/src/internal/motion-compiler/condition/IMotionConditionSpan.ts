/** A stretch in which a reading stays past its bound. */
export interface IMotionConditionSpan {
  /** The first film second past the bound. */
  readonly from: number;

  /** The last film second past the bound. */
  readonly to: number;

  /** The film second at which the reading lies farthest past it. */
  readonly seconds: number;
}
