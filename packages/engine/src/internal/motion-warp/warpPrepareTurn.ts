import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";

/**
 * Prepare the minimum-jerk turn weight over local seconds.
 */
export function warpPrepareTurn(
  start: number,
  end: number,
  rate: number,
): (t: number) => number {
  const duration: number = end - start;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    t <= start ? 0 : share(((t - start) / duration) * rate);
}
