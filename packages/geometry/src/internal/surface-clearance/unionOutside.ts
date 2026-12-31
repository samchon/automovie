import type { IAutoMovieVector3 } from "@automovie/interface";

import { INDEPENDENT_OUTSIDE } from "./INDEPENDENT_OUTSIDE";
import type { IOutsideSolid } from "./IOutsideSolid";
import { OUTSIDE_LIMIT } from "./OUTSIDE_LIMIT";

/**
 * Bound how far triangles stand outside the union of convex solids, metres.
 *
 * A triangle's bound is the least, over the solids, of that solid's greatest
 * corner distance. Corners that lie in different solids therefore keep the
 * distance of the space that the triangle crosses between them.
 *
 * The solids are read in turn. A triangle that one solid holds has the bound
 * zero, which no other solid can lower, so later solids read only the corners of
 * the triangles left. Every point is placed once.
 *
 * @param count The number of points.
 * @param indices Three valid points a triangle, or null where they follow in order.
 * @param used Marks of the points that triangles name, overwritten here. Null marks all.
 * @param pointAt The place of a point in the frame of the solids.
 * @param solids At least one solid.
 * @returns Null when the full evaluation order must be preserved.
 */
export function unionOutside(
  count: number,
  indices: ArrayLike<number> | null,
  used: Uint8Array | null,
  pointAt: (vertex: number) => IAutoMovieVector3,
  solids: readonly IOutsideSolid[],
): number | null {
  let left: number = (indices?.length ?? count) / 3;
  // Face and vertex ordinals must fit the unsigned work lists.
  if (left > 0x100000000 || count > 0x100000000) return null;
  for (const { distance } of solids)
    if (!(INDEPENDENT_OUTSIDE in distance) || distance[INDEPENDENT_OUTSIDE] !== distance)
      return null;
  const needed: Uint8Array = used ?? new Uint8Array(count).fill(1);
  const placed: Float64Array = new Float64Array(3 * count);
  const vertices: Uint32Array = new Uint32Array(count);
  let size: number = 0;
  for (let vertex: number = 0; vertex < count; ++vertex) {
    const { x, y, z } = pointAt(vertex);
    // Even an unused vertex would have reached the original distance query.
    const largest: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    if (largest <= OUTSIDE_LIMIT) {
      if (needed[vertex] === 0) continue;
      vertices[size++] = vertex;
      placed[3 * vertex] = x;
      placed[3 * vertex + 1] = y;
      placed[3 * vertex + 2] = z;
    } else return null;
  }
  if (left === 0) return 0;
  const open: Uint32Array = new Uint32Array(left);
  for (let face: number = 0; face < left; ++face) open[face] = face;
  const least: Float64Array = new Float64Array(left).fill(Infinity);
  const far: Float64Array = new Float64Array(count);
  const point: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
  const corner = (at: number): number => (indices === null ? at : indices[at]!);
  for (let column: number = 0; column < solids.length; ++column) {
    const solid: IOutsideSolid = solids[column]!;
    const last: boolean = column + 1 === solids.length;
    let active: number = 0;
    for (let i: number = 0; i < size; ++i) {
      const vertex: number = vertices[i]!;
      if (column && needed[vertex] === 0) continue;
      if (!last) {
        needed[vertex] = 0;
        vertices[active++] = vertex;
      }
      point.x = placed[3 * vertex]!;
      point.y = placed[3 * vertex + 1]!;
      point.z = placed[3 * vertex + 2]!;
      far[vertex] = solid.distance(point);
    }
    size = active;
    let kept: number = 0;
    let most: number = 0;
    for (let n: number = 0; n < left; ++n) {
      const face: number = open[n]!;
      const a: number = corner(3 * face);
      const b: number = corner(3 * face + 1);
      const c: number = corner(3 * face + 2);
      const bound: number = Math.min(least[face]!, Math.max(far[a]!, far[b]!, far[c]!));
      if (last) {
        most = Math.max(most, bound);
        continue;
      }
      if (bound === 0) continue;
      least[face] = bound;
      needed[c] = 1;
      needed[b] = 1;
      needed[a] = 1;
      open[kept++] = face;
    }
    if (last) return most;
    left = kept;
    if (left === 0) return 0;
  }
  return 0;
}
