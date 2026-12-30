import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { unitAxisDirection } from "./unitAxisDirection";

const MAX_REFLECT_COMPONENT: number = Math.sqrt(Number.MAX_VALUE / 3);

/**
 * Reflect an admitted unit direction in a Householder normal of squared norm
 * `squaredNorm`, through its unit normal when that squared norm is subnormal
 * or overflows.
 */
export function reflectAxisDirection(
  vector: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  squaredNorm: number,
): AutoMovieVector3Tuple {
  // A component past the root of a third of the largest double overflows
  // the squared norm, which then reflects through the unit normal.
  const maxDir: number = Math.max(
    Math.abs(direction[0]),
    Math.abs(direction[1]),
    Math.abs(direction[2]),
  );
  if (
    squaredNorm >= MINIMUM_NORMAL_BINARY64 &&
    maxDir <= MAX_REFLECT_COMPONENT
  )
    return AutoMovieGeometrySolidVector.sub(
      vector,
      AutoMovieGeometrySolidVector.scale(
        direction,
        (2 / squaredNorm) * AutoMovieGeometrySolidVector.dot(direction, vector),
      ),
    );
  if (direction[0] === 0 && direction[1] === 0 && direction[2] === 0)
    return vector;
  const normal: AutoMovieVector3Tuple = unitAxisDirection(
    direction,
    hypotBinary64(direction[0], direction[1], direction[2]),
  );
  return AutoMovieGeometrySolidVector.sub(
    vector,
    AutoMovieGeometrySolidVector.scale(
      normal,
      2 * AutoMovieGeometrySolidVector.dot(normal, vector),
    ),
  );
}
