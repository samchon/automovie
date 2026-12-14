import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../../vectors/vector3/cross";
import { normalize } from "../../vectors/vector3/normalize";

/**
 * A fixed unit direction normal to a nonzero direction.
 */
export function perpendicular(direction: IAutoMovieVector3): IAutoMovieVector3 {
  return normalize(
    cross(
      direction,
      Math.abs(normalize(direction).x) < 0.9
        ? { x: 1, y: 0, z: 0 }
        : { x: 0, y: 1, z: 0 },
    ),
  );
}
