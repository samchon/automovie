import type { AutoMovieCoreMotionSampling } from "../../motion/interpolation/AutoMovieCoreMotionSampling";
import { prepareMinimumJerk } from "../keyframes/motion-sampling/prepareMinimumJerk";

/**
 * Prepare the minimum-jerk turn weight over local seconds.
 */
export function warpPrepareTurn(
  start: number,
  end: number,
  rate: number,
): (t: number) => number {
  const duration: number = end - start;
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    prepareMinimumJerk();
  return (t: number): number =>
    t <= start ? 0 : share(((t - start) / duration) * rate);
}
