import type {
  IAutoMovieSkinFloor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";

/**
 * Prepare the distance from a plane with its relief to a point, along the normal of the plane.
 *
 * @returns The reader of the point at an offset of an array of places.
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): a surface as
 *   heights on a square grid
 */
export function prepareFloorSurface(
  { normal: out, offset, relief }: IAutoMovieSkinFloor.IPlane,
): (places: ArrayLike<number>, at: number) => number {
  const normal: IAutoMovieVector3 = V.normalize(out);
  const along = (
    { x, y, z }: IAutoMovieVector3,
    p: ArrayLike<number>,
    at: number,
  ): number =>
    x * p[at]! + y * p[at + 1]! + z * p[at + 2]!;
  const plane = (p: ArrayLike<number>, at: number): number => along(normal, p, at) -
    offset;
  if (relief === undefined) return plane;
  const { corner, step, columns, heights } = relief;
  const u: IAutoMovieVector3 = V.scale(
    V.normalize(V.addScaled(relief.along, normal, -V.dot(relief.along, normal))),
    1 / step,
  );
  const v: IAutoMovieVector3 = V.cross(normal, u);
  const [startU, startV] = [V.dot(corner, u), V.dot(corner, v)];
  const [lastU, lastV] = [columns - 1, heights.length / columns - 1];
  return (p, at): number => {
    const a: number = Math.max(0, Math.min(lastU, along(u, p, at) - startU));
    const b: number = Math.max(0, Math.min(lastV, along(v, p, at) - startV));
    const column: number = Math.min(lastU - 1, Math.floor(a));
    const row: number = Math.min(lastV - 1, Math.floor(b));
    const slot: number = columns * row + column;
    const [near, far] = [slot, slot + columns].map(
      (one) => heights[one]! + (a - column) * (heights[one + 1]! - heights[one]!),
    ) as [number, number];
    return plane(p, at) - near - (b - row) * (far - near);
  };
}
