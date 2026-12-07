import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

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
  if (closed) return points[AutoMovieEngineMath.positiveModulo(index, count)]!;
  if (index < 0)
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.scale(points[0]!, 2),
      points[1]!,
    );
  if (index >= count)
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.scale(points[count - 1]!, 2),
      points[count - 2]!,
    );
  return points[index]!;
}
