import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";
import { AXIS_DIRECTION_MINIMUM_NORMAL } from "./AXIS_DIRECTION_MINIMUM_NORMAL";
import { unitAxisDirection } from "./unitAxisDirection";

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
  if (
    squaredNorm >= AXIS_DIRECTION_MINIMUM_NORMAL &&
    Math.max(...direction.map(Math.abs)) <= Math.sqrt(Number.MAX_VALUE / 3)
  )
    return AutoMovieCoreSolidVector.sub(
      vector,
      AutoMovieCoreSolidVector.scale(
        direction,
        (2 / squaredNorm) * AutoMovieCoreSolidVector.dot(direction, vector),
      ),
    );
  if (direction.every((value: number): boolean => value === 0)) return vector;
  const normal: AutoMovieVector3Tuple = unitAxisDirection(
    direction,
    Math.hypot(...direction),
  );
  return AutoMovieCoreSolidVector.sub(
    vector,
    AutoMovieCoreSolidVector.scale(
      normal,
      2 * AutoMovieCoreSolidVector.dot(normal, vector),
    ),
  );
}
