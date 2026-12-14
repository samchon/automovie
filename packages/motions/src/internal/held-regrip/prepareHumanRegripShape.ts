import { AutoMovieCoreMotionSampling } from "@automovie/core";

/**
 * Minimum-jerk progress, held at its ends outside [0, 1].
 */
export function prepareHumanRegripShape(): (ratio: number) => number {
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return (ratio: number): number =>
    share(Math.min(1, Math.max(0, ratio)));
}
