/**
 * A closed `[min, max]` interval of allowed rotation about one anatomical axis,
 * in degrees.
 *
 * The ROM validator compares a joint angle with these inclusive bounds;
 * satisfying the interval is not proof of anatomical possibility. Sign
 * convention is per axis, see {@link IAutoMovieJointConstraint}; `min > max` is
 * a malformed constraint.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
export interface IAutoMovieAngleRange {
  /** Lower bound, degrees (inclusive). */
  min: number;

  /** Upper bound, degrees (inclusive). */
  max: number;
}
