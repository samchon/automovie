import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/** Enclose the norm of a nonzero scaled direction from above. */
export function measureProjectionNormUpper(direction: IAutoMovieVector3): number {
  let norm2: number = 0;
  for (const value of [direction.x, direction.y, direction.z])
    norm2 = AutoMovieEngineMath.adjacentFloat64(
      norm2 + AutoMovieEngineMath.adjacentFloat64(value * value, true),
      true,
    );
  let normUpper: number = Math.sqrt(norm2);
  while (
    AutoMovieEngineMath.adjacentFloat64(normUpper * normUpper, false) < norm2
  )
    normUpper = AutoMovieEngineMath.adjacentFloat64(normUpper, true);
  return normUpper;
}
