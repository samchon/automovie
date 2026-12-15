import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceFollow";
import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";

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
