import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * The out-and-back share of a cycle: out by the minimum-jerk share over the
 * first half, back by it over the second, at rest at both ends and at the
 * turn.
 */
export function humanStrokeSwing(share: number): number {
  return share < 0.5
    ? AutoMovieEngineMotionSampling.minimumJerkShare(2 * share)
    : AutoMovieEngineMotionSampling.minimumJerkShare(2 - 2 * share);
}
