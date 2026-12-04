import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { cross } from "./cross";
import { unit } from "./unit";
import { perpendicular } from "./perpendicular";

export function fromYZ(
  origin: AutoMovieVector3Tuple,
  y: AutoMovieVector3Tuple,
  z: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const Y: AutoMovieVector3Tuple = unit(y);
  const Z: AutoMovieVector3Tuple = perpendicular(z, Y);
  return { origin, axes: [cross(Y, Z), Y, Z] };
}
