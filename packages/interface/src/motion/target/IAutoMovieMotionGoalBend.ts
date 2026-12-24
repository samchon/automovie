/**
 * A least flexion of the limb's middle joint (an elbow or a knee kept bent
 * at least this much, as Morrey et al. 1981 report for tasks of daily
 * living).
 *
 * @todo Waits for the engine's goal with a start instant, a frame, bounds and a
 *   tolerance. Then that goal replaces the human defaults here.
 */
export interface IAutoMovieMotionGoalBend {
  /** The variant's tag. */
  type: "bend";
  /** The least flexion, degrees. */
  least: number;
}
