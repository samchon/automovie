import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";

/**
 * A point before or after the list: around a closed path, or mirrored past an
 * open one's end, as three.js continues its curve.
 */
export function neighbour(
  points: readonly IAutoMovieVector3[],
  closed: boolean,
  index: number,
): IAutoMovieVector3 {
  const count: number = points.length;
  if (closed) return points[AutoMovieCoreMath.positiveModulo(index, count)]!;
  if (index < 0)
    return AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.scale(points[0]!, 2),
      points[1]!,
    );
  if (index >= count)
    return AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.scale(points[count - 1]!, 2),
      points[count - 2]!,
    );
  return points[index]!;
}
