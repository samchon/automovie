import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import { HUMAN_F1_EYE_CONSTRUCTION_SEAT_ADVANCE_MM } from "./HUMAN_F1_EYE_CONSTRUCTION_SEAT_ADVANCE_MM";


/** Globe seat: the eye origin advanced along the eye's first axis. */
export function humanF1EyeConstructionSeat(eye: IAutoMovieHumanSegmentFrame): AutoMovieVector3Tuple {
  return AutoMovieEngineSolidVector.add(eye.origin, AutoMovieEngineSolidVector.scale(eye.axes[0], HUMAN_F1_EYE_CONSTRUCTION_SEAT_ADVANCE_MM));
}
