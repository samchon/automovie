/**
 * A rigid weld to the parent.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type.
 */
export interface IAutoMovieJointFixed {
  /** The variant. */
  type: "fixed";
}
