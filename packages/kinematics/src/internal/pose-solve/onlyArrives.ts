import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";

/**
 * Whether a one-sided bound is read on arrival. A passing body's own
 * range is pinned separately. It cannot change another body's side.
 *
 * Such a rate comes to a bound from within. Any other one leaves the bound inward.
 */
export function onlyArrives(
  { side }: Pick<AutoMovieKinematicsPoseSolve.IProps, "side">,
): boolean {
  return side === "left";
}
