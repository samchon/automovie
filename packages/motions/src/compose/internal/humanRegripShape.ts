import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * Minimum-jerk progress, held at its ends outside [0, 1].
 */
export function prepareHumanRegripShape(): (ratio: number) => number {
  return (ratio: number): number =>
    AutoMovieEngineMotionSampling.minimumJerkShare(
      Math.min(1, Math.max(0, ratio)),
    );
}
