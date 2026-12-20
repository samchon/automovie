import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanFaceCentresFromZX } from "./humanFaceCentresFromZX";

/**
 * Construct the anatomical orbital/canthal frame centred on the eyeball:
 * Z along the medial-to-lateral canthal line (`exocanthion - endocanthion`),
 * X the head forward axis orthogonalized against Z, and Y = Z x X.
 *
 * Basis: `Derived` (closed-form landmark frame; palpebral skin is star-shaped
 * about the canthal axis outside the free margin thickness).
 */
export function humanFaceCentresEye(
  globe: AutoMovieVector3Tuple,
  endocanthion: AutoMovieVector3Tuple,
  exocanthion: AutoMovieVector3Tuple,
  forward: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  return humanFaceCentresFromZX(
    globe,
    AutoMovieGeometrySolidVector.sub(exocanthion, endocanthion),
    forward,
  );
}
