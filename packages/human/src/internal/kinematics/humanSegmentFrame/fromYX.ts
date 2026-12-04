import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { cross } from "./cross";
import { unit } from "./unit";
import { perpendicular } from "./perpendicular";

export function fromYX(
  origin: AutoMovieVector3Tuple,
  y: AutoMovieVector3Tuple,
  x: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const Y: AutoMovieVector3Tuple = unit(y);
  const X: AutoMovieVector3Tuple = perpendicular(x, Y);
  return { origin, axes: [X, Y, cross(X, Y)] };
}
