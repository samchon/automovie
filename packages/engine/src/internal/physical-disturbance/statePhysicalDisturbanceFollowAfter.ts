import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";

/** Read the state a piece leaves; an endless piece keeps `state`. */
export function statePhysicalDisturbanceFollowAfter(
  piece: AutoMovieEnginePhysicalDisturbanceFollow.IPreparedPiece,
  state: AutoMovieEnginePhysicalDisturbanceForm.IState,
): AutoMovieEnginePhysicalDisturbanceForm.IState {
  return piece.end === Infinity
    ? state
    : {
        xi: piece.capture(piece.end).position,
        c: piece.center(piece.end),
      };
}
