import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameFromYZ } from "./humanSegmentFrameFromYZ";
import { humanSegmentFrameMid } from "./humanSegmentFrameMid";

/**
 * The femur, Wu et al. 2002 4.4, on the stored side: Y from the femoral epicondyles' midpoint to the hip centre, Z the lateral
 * epicondyle's direction from the medial one made square to Y (in the plane of the hip centre and both epicondyles, to the right on the
 * stored side), X = Y x Z. ISB's origin is the hip centre, the joint the segment pivots about.
 */
export function humanSegmentFrameFemur(
  hip: AutoMovieVector3Tuple,
  lateral: AutoMovieVector3Tuple,
  medial: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  return humanSegmentFrameFromYZ(
    hip,
    AutoMovieGeometrySolidVector.sub(hip, humanSegmentFrameMid(lateral, medial)),
    AutoMovieGeometrySolidVector.sub(lateral, medial),
  );
}
