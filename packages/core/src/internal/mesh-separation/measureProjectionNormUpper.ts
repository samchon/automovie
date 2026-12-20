import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const adjacentFloat64 = AutoMovieGeometryMath.adjacentFloat64;

/** Enclose the norm of a nonzero scaled direction from above. */
export function measureProjectionNormUpper(
  direction: IAutoMovieVector3,
): number {
  let norm2: number = 0;
  for (const value of [direction.x, direction.y, direction.z])
    norm2 = adjacentFloat64(
      norm2 + adjacentFloat64(value * value, true),
      true,
    );
  let normUpper: number = Math.sqrt(norm2);
  while (
    adjacentFloat64(normUpper * normUpper, false) < norm2
  )
    normUpper = adjacentFloat64(normUpper, true);
  return normUpper;
}
