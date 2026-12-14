import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/AutoMovieCorePhysicalDisturbanceFollow";
import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/AutoMovieCorePhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormCapture } from "./preparePhysicalDisturbanceFormCapture";
import { preparePhysicalDisturbanceFormCenter } from "./preparePhysicalDisturbanceFormCenter";

export function preparePhysicalDisturbanceFollowPiece(
  piece: AutoMovieCorePhysicalDisturbanceForm.IPiece,
  omega: number,
): AutoMovieCorePhysicalDisturbanceFollow.IPreparedPiece {
  return {
    ...piece,
    capture: preparePhysicalDisturbanceFormCapture(piece, omega),
    center: preparePhysicalDisturbanceFormCenter(piece, omega),
  };
}
