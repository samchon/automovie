import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * The minimum-jerk progress over a window at a second, held at both ends.
 */
export function humanStanceProgress(window: readonly [number, number], seconds: number): number {
  if (!(window[1] > window[0])) return seconds >= window[1] ? 1 : 0;
  return AutoMovieEngineMotionSampling.minimumJerkShare(
    Math.min(1, Math.max(0, (seconds - window[0]) / (window[1] - window[0]))),
  );
}
