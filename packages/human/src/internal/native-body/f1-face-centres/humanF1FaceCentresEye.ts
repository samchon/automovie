import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanF1FaceCentresFromZX } from "./humanF1FaceCentresFromZX";

/**
 * An eye's frame: origin the globe's centre, Z the canthal line from endocanthion to exocanthion, X the forward direction made square
 * to it, Y = Z x X. The lids' skin is star-shaped about the line through the origin along Z, and a lid's margin is a phase about it.
 */
export function humanF1FaceCentresEye(globe: AutoMovieVector3Tuple, endocanthion: AutoMovieVector3Tuple, exocanthion: AutoMovieVector3Tuple, forward: AutoMovieVector3Tuple): IAutoMovieHumanSegmentFrame {
  return humanF1FaceCentresFromZX(
    globe,
    AutoMovieEngineSolidVector.sub(exocanthion, endocanthion),
    forward,
  );
}
