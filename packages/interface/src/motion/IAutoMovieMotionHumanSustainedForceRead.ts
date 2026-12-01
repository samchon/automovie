import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/**
 * A pure, deterministic force rule.
 *
 * @param seconds Film seconds within the force's interval.
 * @returns The world force at that second, newtons.
 */
export type IAutoMovieMotionHumanSustainedForceRead = (
  seconds: number,
) => IAutoMovieVector3;
