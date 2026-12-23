/**
 * Gaze turns the eye bones.
 *
 * Each eye turns by clinical flexion (positive down) and twist (positive toward
 * the model's own left). At full weight a channel turns the eye by its range in
 * that direction; partial weights scale linearly, so weight `w` is VRM's range
 * map evaluated at `w` of its input maximum. Inner and outer are relative to
 * each eye. The turn adds to any angle the pose authors on that eye.
 *
 * `ValidateModel` requires a skeleton declaring `leftEye` and `rightEye`, and
 * each range at least `0` and within both eyes' range of motion in its
 * direction.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieLookAtBone {
  /** Selects bone gaze. */
  type: "bone";

  /**
   * Degrees an eye turns toward the nose at full weight, VRM's
   * `rangeMapHorizontalInner` output.
   */
  horizontalInner: number;

  /**
   * Degrees an eye turns away from the nose at full weight, VRM's
   * `rangeMapHorizontalOuter` output.
   */
  horizontalOuter: number;

  /**
   * Degrees both eyes turn down at full weight, VRM's `rangeMapVerticalDown`
   * output.
   */
  verticalDown: number;

  /**
   * Degrees both eyes turn up at full weight, VRM's `rangeMapVerticalUp`
   * output.
   */
  verticalUp: number;
}
