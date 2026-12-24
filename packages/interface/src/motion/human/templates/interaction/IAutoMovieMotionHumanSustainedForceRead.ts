import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * A pure, deterministic force rule.
 *
 * @param t Film seconds within the force's interval.
 * @returns The world force at that second, newtons.
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanSustainedForceRead = (
  t: number,
) => IAutoMovieVector3;
