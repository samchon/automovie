import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import { ROUND_OFF_SNAP_DEGREES } from "./ROUND_OFF_SNAP_DEGREES";

/** Prepare the two quarter turns, in degrees, along the round-off wheel. */
export function prepareRoundOffTurn(sign: number): (angle: number) => number {
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (angle: number): number =>
    sign * (90 * share(angle / ENTRY) + 90 * share((angle - 180) / ROUND_OFF_SNAP_DEGREES));
}

/**
 * The wheel's angle by which the first quarter turn is made, degrees
 * (provisional: before the first hand bears).
 */
const ENTRY: number = 60;
