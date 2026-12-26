import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";

/**
 * Whether the rates are those with which a part comes to the second, because nothing of it goes on behind.
 *
 * Such a rate comes to a bound from within. Any other one leaves the bound inward.
 */
export function onlyArrives({ side, passing }: Pick<AutoMovieKinematicsPoseSolve.IProps, "side" | "passing">): boolean {
  return side === "left" && !passing?.length;
}
