import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormCapture } from "./preparePhysicalDisturbanceFormCapture";
import { preparePhysicalDisturbanceFormCenter } from "./preparePhysicalDisturbanceFormCenter";

export function preparePhysicalDisturbanceFollowPiece(
  piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece,
  omega: number,
): AutoMovieEnginePhysicalDisturbanceFollow.IPreparedPiece {
  return {
    ...piece,
    capture: preparePhysicalDisturbanceFormCapture(
      piece,
      omega,
    ),
    center: preparePhysicalDisturbanceFormCenter(piece, omega),
  };
}
