import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame as Frame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { Vec } from "./Vec";
import { SEAT_ADVANCE_MM } from "./SEAT_ADVANCE_MM";

export function seat(eye: IAutoMovieHumanSegmentFrame): Vec {
  return Frame.add(eye.origin, Frame.scale(eye.axes[0], SEAT_ADVANCE_MM));
}
