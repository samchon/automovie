import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFramePerpendicular } from "./humanSegmentFramePerpendicular";
import { humanSegmentFrameUnit } from "./humanSegmentFrameUnit";

/** A frame from an exact X and a hint for Y: Y is the hint made square to X, Z = X x Y. */
export function humanSegmentFrameFromXY(
  origin: AutoMovieVector3Tuple,
  x: AutoMovieVector3Tuple,
  y: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const X: AutoMovieVector3Tuple = humanSegmentFrameUnit(x);
  const Y: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(y, X);
  return { origin, axes: [X, Y, AutoMovieCoreSolidVector.cross(X, Y)] };
}
