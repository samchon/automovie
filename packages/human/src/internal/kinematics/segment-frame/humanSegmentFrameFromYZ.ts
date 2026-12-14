import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFramePerpendicular } from "./humanSegmentFramePerpendicular";
import { humanSegmentFrameUnit } from "./humanSegmentFrameUnit";

/** A frame from an exact Y and a hint for Z: Z is the hint made square to Y, X = Y x Z. */
export function humanSegmentFrameFromYZ(
  origin: AutoMovieVector3Tuple,
  y: AutoMovieVector3Tuple,
  z: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const Y: AutoMovieVector3Tuple = humanSegmentFrameUnit(y);
  const Z: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(z, Y);
  return { origin, axes: [AutoMovieCoreSolidVector.cross(Y, Z), Y, Z] };
}
