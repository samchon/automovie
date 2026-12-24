import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../vectors/vector3/addScaled";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";

/**
 * The axis that directions spread about: square to the direction and as near the
 * normal of the waves' surface as that leaves. Waves that travel along the normal
 * have no such axis and take the world axis that leans least toward them, made
 * square to them.
 *
 * @param direction Unit vector.
 * @param normal Unit vector.
 */
export function spectralSpreadAxis(
  direction: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  const square = (from: IAutoMovieVector3): IAutoMovieVector3 => addScaled(
    from,
    direction,
    -dot(from, direction),
  );
  const axis: IAutoMovieVector3 = square(normal);
  // Beside rounding the direction runs along the normal.
  if (length(axis) > 4 * Number.EPSILON) return normalize(axis);
  const [x, y, z]: readonly [number, number, number] = [
    Math.abs(direction.x),
    Math.abs(direction.y),
    Math.abs(direction.z),
  ];
  return normalize(
    square(
      x <= y && x <= z
        ? { x: 1, y: 0, z: 0 }
        : z <= y
          ? { x: 0, y: 0, z: 1 }
          : { x: 0, y: 1, z: 0 },
    ),
  );
}
