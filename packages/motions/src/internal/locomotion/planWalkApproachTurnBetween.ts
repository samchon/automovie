import { AutoMovieEngineMath } from "@automovie/engine";


/**
 * The turn from one heading to another, degrees in [-180, 180), so a heading
 * crossing ±180 is not read as a whole turn.
 */
export function planWalkApproachTurnBetween(from: number, to: number): number {
  return AutoMovieEngineMath.wrapDegrees(to - from);
}
