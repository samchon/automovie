import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieGarmentStretchSet } from "@automovie/interface";

/**
 * Project one cloth triangle along a skin face normal. The side of an edge
 * is the scalar triple product used by Möller and Trumbore (1997, pp. 22–24).
 * Use one dyadic grid for the six vertices and both metric distances.
 * Clip tilted panels to the standoff slab. Enclose each irrational cut
 * between adjacent grid planes so only their difference remains uncertain.
 */
export function garmentProjection(
  skin: readonly number[],
  cloth: readonly number[],
  range: IAutoMovieGarmentStretchSet.ICoverage["standoff"],
): { planes: Point[]; possible?: Point[] } | null {
  const grid: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(
    [...skin, ...cloth, range.minimum, range.maximum],
  );
  function point(i: number): Point {
    return [grid[i]!, grid[i + 1]!, grid[i + 2]!];
  }
  function subtract(a: Point, b: Point): Point {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function cross(a: Point, b: Point): Point {
    return [
      a[1] * b[2] - b[1] * a[2],
      a[2] * b[0] - b[2] * a[0],
      a[0] * b[1] - b[0] * a[1],
    ];
  }
  function dot(a: Point, b: Point): bigint {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  const a: Point = point(0);
  const b: Point = point(3);
  const c: Point = point(6);
  const normal: Point = cross(subtract(b, a), subtract(c, a));
  const square: bigint = dot(normal, normal);
  const low: bigint = grid[18]! * grid[18]! * square;
  const high: bigint = grid[19]! * grid[19]! * square;
  const panel: Point[] = [point(9), point(12), point(15)];
  const heights: bigint[] = [];
  let below: number = 0;
  let above: number = 0;
  const planes: Point[] = [];
  for (let i: number = 0; i < 3; ++i) {
    const p: Point = panel[i]!;
    const distance: bigint = dot(normal, subtract(p, a));
    heights.push(distance);
    if (distance < 0n || distance * distance < low) ++below;
    else if (distance * distance > high) ++above;
    const inward: Point = cross(normal, subtract(panel[(i + 1) % 3]!, p));
    const sign: bigint = dot(inward, subtract(panel[(i + 2) % 3]!, p));
    if (sign === 0n) return null;
    const axis: Point = sign > 0n
      ? inward
      : [-inward[0], -inward[1], -inward[2]];
    const plane: Point = [
      dot(axis, subtract(a, p)),
      dot(axis, subtract(b, p)),
      dot(axis, subtract(c, p)),
    ];
    if (plane.every((value: bigint): boolean => value <= 0n)) return null;
    planes.push(plane);
  }
  if (below === 3 || above === 3) return null;
  if (!below && !above) return { planes };
  // Each edge plane gives the unnormalized barycentric weight of the
  // opposite vertex. Interpolate signed height on that same denominator.
  const sum = planes[0]![0] + planes[1]![0] + planes[2]![0];
  function height(k: number): bigint {
    return planes[0]![k]! * heights[2]! +
      planes[1]![k]! * heights[0]! +
      planes[2]![k]! * heights[1]!;
  }
  const distances: Point = [height(0), height(1), height(2)];
  const possible = planes.slice();
  let uncertain = false;
  function clip(square: bigint, sign: bigint): void {
    const floor = AutoMovieGeometryBinary64Operations.integerSqrt(square);
    const ceil = floor * floor === square ? floor : floor + 1n;
    uncertain ||= floor !== ceil;
    function side(bound: bigint): Point {
      const base = bound * sum;
      return [
        sign * (distances[0] - base),
        sign * (distances[1] - base),
        sign * (distances[2] - base),
      ];
    }
    planes.push(side(sign > 0n ? ceil : floor));
    possible.push(side(sign > 0n ? floor : ceil));
  }
  if (below) clip(low, 1n);
  if (above) clip(high, -1n);
  return uncertain ? { planes, possible } : { planes };
}

type Point = readonly [bigint, bigint, bigint];
