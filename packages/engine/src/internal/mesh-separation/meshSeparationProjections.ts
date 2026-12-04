import type { IAutoMovieProjectionIntervals, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/*
 * The three coordinate names, read in a fixed order.
 */
const MEASURE_PROJECTION_INTERVALS_AXES: readonly ("x" | "y" | "z")[] = [
  "x",
  "y",
  "z",
];

/**
 * Enclose each point's projection onto a stored direction in an outward
 * rounded interval, relative to an origin.
 *
 * Points, origin and direction share one metre frame. The direction is scaled
 * so its largest absolute component is one, and is taken as stored: rounding
 * in how a caller proposed it never matters, because the intervals enclose
 * the projections of the supplied points onto exactly this direction. The
 * result also carries an upper enclosure of that scaled direction's norm, so
 * a caller can turn an interval gap into a Euclidean lower bound. A zero
 * direction yields `[0, 0]` for every point and a zero norm, which proves no
 * separation. The origin defaults to the first point.
 *
 * Throws on an empty point run, a missing coordinate in a point, the origin
 * or the direction, and, through `adjacentFloat64`, on a difference or
 * enclosure step that overflows. Projection separation and attachment contact
 * are the two consumers.
 *
 * @param points Points to project, read only.
 * @param raw Stored direction, read only.
 * @param origin Reference point the projections are measured from.
 * @returns One owned interval per point and the norm enclosure.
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
  const normUpper: number = measureProjectionNormUpper(direction);
  const intervals: [number, number][] = points.map(
    (point: IAutoMovieVector3): [number, number] =>
      measureProjectionInterval(point, direction, origin),
  );
  return { intervals, normUpper };
}

/**
 * Prove a convex-hull separation lower bound along one supplied direction.
 *
 * Both nonempty vertex runs and the direction use one finite XYZ frame.
 * Return a nonnegative bound in metres. A zero direction or overlapping
 * projection intervals returns zero, which leaves separation unresolved. An
 * empty run or unrepresentable projection enclosure raises an error. A
 * coordinate-axis proof can use two opposite box corners.
 */
export function boundProjectionSeparation(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
  raw: IAutoMovieVector3,
): number {
  if (a.length === 0 || b.length === 0)
    throw new Error(
      "Projection separation requires nonempty vertices and direction.",
    );
  const measured: IAutoMovieProjectionIntervals = measureProjectionIntervals(
    a.concat(b),
    raw,
    a[0],
  );
  if (measured.normUpper === 0) return 0;
  let leftLow: number = Infinity;
  let leftHigh: number = -Infinity;
  let rightLow: number = Infinity;
  let rightHigh: number = -Infinity;
  measured.intervals.forEach(
    ([low, high]: [number, number], index: number): void => {
      if (index < a.length) {
        leftLow = Math.min(leftLow, low);
        leftHigh = Math.max(leftHigh, high);
      } else {
        rightLow = Math.min(rightLow, low);
        rightHigh = Math.max(rightHigh, high);
      }
    },
  );
  return projectionSeparationGap(
    leftLow,
    leftHigh,
    rightLow,
    rightHigh,
    measured.normUpper,
  );
}

export interface ISeparationProjection {
  low: number;
  high: number;
  normUpper: number;
}

/* Reduce the query-side projections for a coordinate axis once per walk. */
export function prepareSeparationProjection(
  points: readonly IAutoMovieVector3[],
  origin: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): ISeparationProjection {
  const normUpper: number = measureProjectionNormUpper(direction);
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const point of points) {
    const interval: [number, number] = measureProjectionInterval(point, direction, origin);
    low = Math.min(low, interval[0]);
    high = Math.max(high, interval[1]);
  }
  return { low, high, normUpper };
}

/* Upper enclosure of the norm of a nonzero, scaled direction. */
function measureProjectionNormUpper(direction: IAutoMovieVector3): number {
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

/* Enclose one stored point's projection with the original directed rounding. */
export function measureProjectionInterval(
  point: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  origin: IAutoMovieVector3,
): [number, number] {
  let low: number = 0;
  let high: number = 0;
  for (const axis of MEASURE_PROJECTION_INTERVALS_AXES) {
    const component: number = direction[axis];
    if (component === 0) continue;
    const difference: number = point[axis] - origin[axis];
    const below: number =
      AutoMovieEngineMath.adjacentFloat64(difference, false) * component;
    const above: number =
      AutoMovieEngineMath.adjacentFloat64(difference, true) * component;
    low = AutoMovieEngineMath.adjacentFloat64(
      low + AutoMovieEngineMath.adjacentFloat64(Math.min(below, above), false),
      false,
    );
    high = AutoMovieEngineMath.adjacentFloat64(
      high + AutoMovieEngineMath.adjacentFloat64(Math.max(below, above), true),
      true,
    );
  }
  return [low, high];
}

/* Lower enclosure of the distance proved by two outward-rounded intervals. */
export function projectionSeparationGap(
  leftLow: number,
  leftHigh: number,
  rightLow: number,
  rightHigh: number,
  normUpper: number,
): number {
  const gap: number = Math.max(
    AutoMovieEngineMath.adjacentFloat64(leftLow - rightHigh, false),
    AutoMovieEngineMath.adjacentFloat64(rightLow - leftHigh, false),
  );
  return gap > 0
    ? Math.max(0, AutoMovieEngineMath.adjacentFloat64(gap / normUpper, false))
    : 0;
}
