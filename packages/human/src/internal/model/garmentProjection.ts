import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieGarmentStretchSet } from "@automovie/interface";

/**
 * Project one cloth triangle along a skin face normal. The side of an edge
 * is the scalar triple product used by Möller and Trumbore (1997, pp. 22–24).
 * Use one dyadic grid for the six vertices and both metric distances.
 * A tilted triangle straddling a slab boundary needs additional clipping.
 */
export function garmentProjection(
  skin: readonly number[],
  cloth: readonly number[],
  range: IAutoMovieGarmentStretchSet.ICoverage["standoff"],
): { planes: Point[]; certain: boolean } | null {
  const grid: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([
    ...skin, ...cloth, range.minimum, range.maximum,
  ]);
  function point(i: number): Point {
    return [grid[i]!, grid[i + 1]!, grid[i + 2]!];
  }
  function subtract(a: Point, b: Point): Point {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function cross(a: Point, b: Point): Point {
    return [a[1] * b[2] - b[1] * a[2], a[2] * b[0] - b[2] * a[0], a[0] * b[1] - b[0] * a[1]];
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
  let below: number = 0;
  let above: number = 0;
  const planes: Point[] = [];
  for (let i: number = 0; i < 3; ++i) {
    const p: Point = panel[i]!;
    const distance: bigint = dot(normal, subtract(p, a));
    if (distance < 0n || distance * distance < low) ++below;
    else if (distance * distance > high) ++above;
    const inward: Point = cross(normal, subtract(panel[(i + 1) % 3]!, p));
    const sign: bigint = dot(inward, subtract(panel[(i + 2) % 3]!, p));
    if (sign === 0n) return null;
    const axis: Point = sign > 0n ? inward : [-inward[0], -inward[1], -inward[2]];
    const plane: Point = [dot(axis, subtract(a, p)), dot(axis, subtract(b, p)), dot(axis, subtract(c, p))];
    if (plane.every((value: bigint): boolean => value <= 0n)) return null;
    planes.push(plane);
  }
  if (below === 3 || above === 3) return null;
  return { planes, certain: below === 0 && above === 0 };
}

type Point = readonly [bigint, bigint, bigint];
