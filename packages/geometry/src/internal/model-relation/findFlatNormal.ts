import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../vectors/vector3/cross";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

/**
 * Unit normal of the plane that points without a volume lie on.
 *
 * It is read from the widest triangle on the longest reach from the first point,
 * so that rounding turns it least. Points on one line have no plane of their
 * own, and any direction across the line serves.
 */
export function findFlatNormal(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3 {
  const reaches: readonly IAutoMovieVector3[] = points.map((point) =>
    subtract(point, points[0]!),
  );
  const longest = (list: readonly IAutoMovieVector3[]): IAutoMovieVector3 =>
    list.reduce((best, one) => length(one) > length(best) ? one : best);
  const line: IAutoMovieVector3 = longest(reaches);
  const normal: IAutoMovieVector3 = longest(
    reaches.map((reach) => cross(line, reach)),
  );
  const size: number = length(normal);
  if (size > 0) return scale(normal, 1 / size);
  const across: IAutoMovieVector3 = longest([
    cross(line, { x: 1, y: 0, z: 0 }),
    cross(line, { x: 0, y: 1, z: 0 }),
  ]);
  return length(across) > 0
    ? scale(across, 1 / length(across))
    : { x: 0, y: 1, z: 0 };
}
