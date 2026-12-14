import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/AutoMovieCorePhysicalDisturbanceFollow";
import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/AutoMovieCorePhysicalDisturbanceForm";

/** Read the state a piece leaves; an endless piece keeps `state`. */
export function statePhysicalDisturbanceFollowAfter(
  piece: AutoMovieCorePhysicalDisturbanceFollow.IPreparedPiece,
  state: AutoMovieCorePhysicalDisturbanceForm.IState,
): AutoMovieCorePhysicalDisturbanceForm.IState {
  return piece.end === Infinity
    ? state
    : {
        xi: piece.capture(piece.end).position,
        c: piece.center(piece.end),
      };
}
