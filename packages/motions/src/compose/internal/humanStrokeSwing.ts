import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * The out-and-back weight at a ratio of a cycle: out by the minimum-jerk share
 * over the first half, back by it over the second, at rest at both ends and at
 * the turn.
 */
export function humanStrokeSwing(ratio: number): number {
  return ratio < 0.5
    ? AutoMovieEngineMotionSampling.minimumJerkShare(2 * ratio)
    : AutoMovieEngineMotionSampling.minimumJerkShare(2 - 2 * ratio);
}
