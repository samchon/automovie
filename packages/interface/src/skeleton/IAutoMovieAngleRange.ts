/**
 * A closed `[min, max]` interval of allowed rotation about one anatomical axis,
 * in degrees.
 *
 * The ROM validator compares a joint angle with these inclusive bounds;
 * satisfying the interval is not proof of anatomical possibility. Sign
 * convention is per axis, see {@link IAutoMovieJointConstraint}; `min > max` is
 * a malformed constraint.
 */
export interface IAutoMovieAngleRange {
  /** Lower bound, degrees (inclusive). */
  min: number;

  /** Upper bound, degrees (inclusive). */
  max: number;
}
