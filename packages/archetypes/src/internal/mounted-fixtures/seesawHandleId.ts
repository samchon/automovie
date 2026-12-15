import type { AutoMovieArchetypeSeesaw } from "../../architecture/structure/AutoMovieArchetypeSeesaw";
import type { SeesawBeamEnd } from "./SeesawBeamEnd";
import type { SeesawHandSide } from "./SeesawHandSide";

/**
 * The handle id at one end of the beam for one of its rider's hands.
 */
export function seesawHandleId(
  end: SeesawBeamEnd,
  hand: SeesawHandSide,
): AutoMovieArchetypeSeesaw.BeamAffordance {
  if (end > 0) return hand === "Left" ? "frontLeftHandle" : "frontRightHandle";
  return hand === "Left" ? "rearLeftHandle" : "rearRightHandle";
}
