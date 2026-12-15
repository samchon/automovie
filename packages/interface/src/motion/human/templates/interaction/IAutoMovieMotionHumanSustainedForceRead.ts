import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * A pure, deterministic force rule.
 *
 * @param t Film seconds within the force's interval.
 * @returns The world force at that second, newtons.
 */
export type IAutoMovieMotionHumanSustainedForceRead = (
  t: number,
) => IAutoMovieVector3;
