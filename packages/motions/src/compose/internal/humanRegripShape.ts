import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * Minimum-jerk progress, held at its ends outside [0, 1].
 */
export function humanRegripShape(progress: number): number {
  return AutoMovieEngineMotionSampling.minimumJerkShare(
    Math.min(1, Math.max(0, progress)),
  );
}
