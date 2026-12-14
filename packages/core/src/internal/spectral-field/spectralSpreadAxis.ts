import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../vectors/vector3/addScaled";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";

// The axis directions spread about: square to the direction and as near +Y as
// that leaves, or +X for a vertical direction.
export function spectralSpreadAxis(
  direction: IAutoMovieVector3,
): IAutoMovieVector3 {
  const axis: IAutoMovieVector3 = addScaled(
    { x: 0, y: 1, z: 0 },
    direction,
    -direction.y,
  );
  return length(axis) > Number.EPSILON ? normalize(axis) : { x: 1, y: 0, z: 0 };
}
