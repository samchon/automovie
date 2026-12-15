import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceFollow";
import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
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
