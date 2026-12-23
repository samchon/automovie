import type { IAutoMovieMotionHumanQuantity } from "../authoring/IAutoMovieMotionHumanQuantity";

/**
 * A crouch's depth as the knee's flexion at its lowest pose.
 *
 * The shank tilts forward by the crouching ankle's dorsiflexion (the
 * defaults' `crouch.ankle`, 28 degrees, the most measured while crouching;
 * Hyodo et al. 2017, Braz J Phys Ther 21:159), no more than the ankle's
 * range, plus the heel lift when the heels
 * are up, and the thigh takes the rest of the knee flexion, so the hip
 * joints' place over the ankles follows from the leg's two lengths. On the
 * way down the shank and the thigh tilt together by the descent's share, so
 * the heel stays down until the ankle reaches its range and then rises about
 * the toes' joint by the rest: the heel-off of a range-limited ankle.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanTrunkKnee {
  /** The variant. */
  type: "knee";

  /**
   * The knee's flexion at the lowest pose, degrees; positive.
   *
   * @exclusiveMinimum 0
   */
  degrees: number | IAutoMovieMotionHumanQuantity;

  /**
   * `flat` keeps the heels down. With `up`, the hip aligns vertically
   * over the ankle at full depth. The heel rotates about the toe joint
   * once the ankle reaches its limit. Defaults to `flat`.
   */
  heels?: "flat" | "up";
}
