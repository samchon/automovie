import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { fromYZ } from "./fromYZ";
import { mid } from "./mid";
import { sub } from "./sub";

export function femur(
  hip: AutoMovieVector3Tuple,
  lateral: AutoMovieVector3Tuple,
  medial: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  return fromYZ(hip, sub(hip, mid(lateral, medial)), sub(lateral, medial));
}
