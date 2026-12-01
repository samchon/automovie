/** A closed interval of one joint value. */
export interface IAutoMovieJointLimitRange {
  /** The variant. */
  type: "range";

  /** The least value, in the joint's unit; `-Infinity` for no lower bound. */
  min: number;

  /**
   * The greatest value, in the joint's unit, at least `min`; `Infinity` for
   * no upper bound.
   */
  max: number;
}
