import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameMid } from "./humanSegmentFrameMid";
import { humanSegmentFramePerpendicular } from "./humanSegmentFramePerpendicular";
import { humanSegmentFrameUnit } from "./humanSegmentFrameUnit";

/**
 * The humerus, Wu et al. 2005 2.3.4 option 1, on the stored side: Y from the epicondyles' midpoint to the glenohumeral centre, X the
 * normal of the plane through GH, EL and EM, forward, Z = X x Y. With EL lateral (+Z) and EM medial, `(EL - GH) x (EM - GH)` points
 * forward, so no hint is needed. ISB's origin is GH, which is also the joint the segment pivots about.
 */
export function humanSegmentFrameHumerus(
  gh: AutoMovieVector3Tuple,
  el: AutoMovieVector3Tuple,
  em: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const Y: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieGeometrySolidVector.sub(gh, humanSegmentFrameMid(el, em)),
  );
  const X: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(
    AutoMovieGeometrySolidVector.cross(
      AutoMovieGeometrySolidVector.sub(el, gh),
      AutoMovieGeometrySolidVector.sub(em, gh),
    ),
    Y,
  );
  return { origin: gh, axes: [X, Y, AutoMovieGeometrySolidVector.cross(X, Y)] };
}
