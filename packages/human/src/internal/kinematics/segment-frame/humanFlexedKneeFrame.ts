import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameFromYZ } from "./humanSegmentFrameFromYZ";

/**
 * Derived from a flexed calibration with zero varus and valgus. The hinge
 * is perpendicular to both links. Y points from ankle to knee, so positive
 * rotation about -Z continues the observed bend. A straight leg cannot
 * supply this observation. Do not use a standing survey in its place.
 */
export function humanFlexedKneeFrame(
  hip: AutoMovieVector3Tuple,
  knee: AutoMovieVector3Tuple,
  ankle: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const proximal = V.sub(knee, ankle);
  return humanSegmentFrameFromYZ(
    knee,
    proximal,
    V.cross(proximal, V.sub(hip, knee)),
  );
}
