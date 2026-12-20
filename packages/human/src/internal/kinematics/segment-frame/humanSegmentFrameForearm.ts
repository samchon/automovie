import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameMid } from "./humanSegmentFrameMid";
import { humanSegmentFramePerpendicular } from "./humanSegmentFramePerpendicular";
import { humanSegmentFrameUnit } from "./humanSegmentFrameUnit";

/**
 * The forearm, Wu et al. 2005 2.3.6, on the stored side: Y from the ulnar styloid US to the epicondyles' midpoint, X the normal of the
 * plane through US, RS and that midpoint, forward, Z = X x Y. With RS lateral of US in the anatomical position, `(E - US) x (RS - US)`
 * points forward. The origin is the elbow centre the segment pivots about; ISB's origin US is a constant translation inside the segment
 * that changes no axis and no joint angle.
 */
export function humanSegmentFrameForearm(
  elbow: AutoMovieVector3Tuple,
  us: AutoMovieVector3Tuple,
  rs: AutoMovieVector3Tuple,
  el: AutoMovieVector3Tuple,
  em: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const e: AutoMovieVector3Tuple = humanSegmentFrameMid(el, em);
  const Y: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieGeometrySolidVector.sub(e, us),
  );
  const X: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(
    AutoMovieGeometrySolidVector.cross(
      AutoMovieGeometrySolidVector.sub(e, us),
      AutoMovieGeometrySolidVector.sub(rs, us),
    ),
    Y,
  );
  return {
    origin: elbow,
    axes: [X, Y, AutoMovieGeometrySolidVector.cross(X, Y)],
  };
}
