import type {
  IAutoMovieProjectionIntervals,
  IAutoMovieVector3,
} from "@automovie/interface";

import { adjacentFloat64 } from "../../math/internal/adjacentFloat64";

/*
 * Enclose each point's projection onto a stored direction in an outward rounded
 * interval, relative to an origin.
 *
 * Points, origin and direction share one metre frame. The direction is scaled
 * so its largest absolute component is one, and is taken as stored: rounding in
 * how a caller proposed it never matters, because the intervals enclose the
 * projections of the supplied points onto exactly this direction. The result
 * also carries an upper enclosure of that scaled direction's norm, so a caller
 * can turn an interval gap into a Euclidean lower bound. A zero direction
 * yields `[0, 0]` for every point and a zero norm, which proves no separation.
 * The origin defaults to the first point.
 *
 * Throws on an empty point run, a missing coordinate in a point,
 * the origin or the direction, and, through `adjacentFloat64`, on a
 * difference or enclosure step that overflows. Projection separation and
 * attachment contact are the two consumers.
 * Parameter points: Points to project, read only.
 * Parameter raw: Stored direction, read only.
 * Parameter origin: Reference point the projections are measured from.
 * Returns: One owned interval per point and the norm enclosure.
 */
export function measureProjectionIntervals(
  points: readonly IAutoMovieVector3[],
  raw: IAutoMovieVector3,
  origin: IAutoMovieVector3 = points[0]!,
): IAutoMovieProjectionIntervals {
  if (points.length === 0)
    throw new Error("Projection intervals require nonempty points.");
  const scale: number = Math.max(
    Math.abs(raw.x),
    Math.abs(raw.y),
    Math.abs(raw.z),
  );
  if (scale === 0)
    return {
      intervals: points.map((): [number, number] => [0, 0]),
      normUpper: 0,
    };
  const direction: IAutoMovieVector3 = {
    x: raw.x / scale,
    y: raw.y / scale,
    z: raw.z / scale,
  };
  let norm2: number = 0;
  for (const value of [direction.x, direction.y, direction.z])
    norm2 = adjacentFloat64(norm2 + adjacentFloat64(value * value, true), true);
  let normUpper: number = Math.sqrt(norm2);
  while (adjacentFloat64(normUpper * normUpper, false) < norm2)
    normUpper = adjacentFloat64(normUpper, true);
  const intervals: [number, number][] = points.map(
    (point: IAutoMovieVector3): [number, number] => {
      let low: number = 0;
      let high: number = 0;
      for (const axis of AXES) {
        const component: number = direction[axis];
        if (component === 0) continue;
        const difference: number = point[axis] - origin[axis];
        const below: number = adjacentFloat64(difference, false) * component;
        const above: number = adjacentFloat64(difference, true) * component;
        low = adjacentFloat64(low + adjacentFloat64(Math.min(below, above), false), false);
        high = adjacentFloat64(high + adjacentFloat64(Math.max(below, above), true), true);
      }
      return [low, high];
    },
  );
  return { intervals, normUpper };
}

/*
 * The three coordinate names, read in a fixed order.
 */
const AXES: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];
