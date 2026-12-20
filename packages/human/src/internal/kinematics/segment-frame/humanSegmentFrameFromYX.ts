import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFramePerpendicular } from "./humanSegmentFramePerpendicular";
import { humanSegmentFrameUnit } from "./humanSegmentFrameUnit";

/** A frame from an exact Y and a hint for X: X is the hint made square to Y, Z = X x Y. */
export function humanSegmentFrameFromYX(
  origin: AutoMovieVector3Tuple,
  y: AutoMovieVector3Tuple,
  x: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const Y: AutoMovieVector3Tuple = humanSegmentFrameUnit(y);
  const X: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(x, Y);
  return { origin, axes: [X, Y, AutoMovieGeometrySolidVector.cross(X, Y)] };
}
