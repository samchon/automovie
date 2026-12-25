import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISingleGate } from "./ISingleGate";
import type { ISinglePlacement } from "./ISinglePlacement";

/**
 * Place a camera of fixed rotation so that the points touch the gate's upper
 * and lower edges and are centred on its column in the picture.
 *
 * Gaffer 1ed7cca1bb0f src/GafferScene/FramingConstraint.cpp:265–332,503–562:
 * each edge is a plane, moved to its limiting point. The two planes meet at the
 * camera's height and depth, whatever the depths of the points are. The outer
 * points in the picture then depend on the sideways place, so that place is the
 * root of a function which falls strictly and is linear while the same two
 * points stay outermost.
 *
 * @reference [Gaffer](https://github.com/GafferHQ/gaffer): the planes of a frame moved
 * to their limiting points
 */
export function fitSingle(
  input: Pick<ISinglePlacement, "points" | "projection">,
  gate: ISingleGate,
): IAutoMovieResolvedCamera | null {
  const { points, projection: p } = input;
  const { rotation, inverse, upper, lower, centre } = gate;
  if (points.length < 2) return null;
  const base: IAutoMovieVector3 = points[0]!;
  const locals: readonly IAutoMovieVector3[] = points.map(
    (point): IAutoMovieVector3 =>
      AutoMovieGeometryQuaternion.rotateVector(
        inverse,
        AutoMovieGeometryVector3.subtract(point, base),
      ),
  );
  const high: number = Math.max(
    ...locals.map(({ y, z }): number => y + upper * z),
  );
  const low: number = Math.min(
    ...locals.map(({ y, z }): number => y + lower * z),
  );
  const depth: number = (high - low) / (upper - lower);
  const distances: readonly number[] = locals.map(({ z }): number => depth - z);
  if (
    distances.some((distance): boolean => !(distance >= p.near && distance <= p.far))
  )
    return null;

  const columns: readonly number[] = locals.map(
    ({ x }, i): number => x - centre * distances[i]!,
  );
  let left: number = Math.min(...columns);
  let right: number = Math.max(...columns);
  let x: number = left / 2 + right / 2;
  while (left < right) {
    let first: number = 0;
    let last: number = 0;
    for (let i: number = 1; i < locals.length; ++i) {
      const slope: number = (locals[i]!.x - x) / distances[i]!;
      if (slope < (locals[first]!.x - x) / distances[first]!) first = i;
      if (slope > (locals[last]!.x - x) / distances[last]!) last = i;
    }
    const a: number = distances[first]!;
    const b: number = distances[last]!;
    // The weighted form of x_a / a + x_b / b − 2 c = x (1 / a + 1 / b).
    const root: number = (columns[first]! * b + columns[last]! * a) / (a + b);
    if (root === x) break;
    if (root > x) left = x;
    else right = x;
    const middle: number = left / 2 + right / 2;
    if (root > left && root < right) x = root;
    else if (middle > left && middle < right) x = middle;
    else break;
  }
  const position: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    base,
    AutoMovieGeometryQuaternion.rotateVector(rotation, {
      x,
      y: high - upper * depth,
      z: depth,
    }),
  );
  // Own-arithmetic overflow check on camera position reconstruction.
  return Math.abs(position.x) === Infinity || Math.abs(position.y) === Infinity || Math.abs(position.z) === Infinity
    ? null
    : { position, rotation };
}
