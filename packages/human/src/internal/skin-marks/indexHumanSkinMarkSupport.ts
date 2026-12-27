import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";

import type { IHumanSkinMarkSupport } from "./IHumanSkinMarkSupport";

/**
 * List the marks whose support reaches each triangle across the connected rest
 * surface.
 *
 * A mark spreads from the triangle holding its centre to every triangle that
 * shares a physical vertex with one already reached and has a point within
 * the mark's reach of the centre. Physical vertices join seam duplicates, so a
 * mark crosses a seam whole. A surface that is merely near, such as the other
 * lip, a neighbouring finger or a fold's opposite side, is reached only through
 * a chain of triangles lying within the reach, so contact at rest never
 * transfers a mark, and posing never consults this index.
 *
 * @param positions Flat rest positions, metres.
 * @param corners Triangle vertex indices, three per triangle.
 * @param physical Dense physical identity ordinal per vertex.
 * @param centres Flat rest centre per mark, metres.
 * @param holding Triangle number holding each mark's centre.
 * @param reach Support radius per mark, metres.
 * @param closed One per triangle that the given mark never spreads over, or
 *   undefined for none.
 * @returns Each triangle's marks, ascending.
 */
export function indexHumanSkinMarkSupport(
  positions: Float64Array,
  corners: Int32Array,
  physical: ArrayLike<number>,
  centres: Float64Array,
  holding: Int32Array,
  reach: Float64Array,
  closed?: (mark: number) => Uint8Array | undefined,
): IHumanSkinMarkSupport {
  const triangleCount: number = corners.length / 3;
  let identityCount: number = 0;
  for (let v: number = 0; v < physical.length; ++v)
    if (physical[v]! >= identityCount) identityCount = physical[v]! + 1;
  // Triangles incident to each physical vertex, by counting sort.
  const start: Int32Array = new Int32Array(identityCount + 1);
  for (let i: number = 0; i < corners.length; ++i)
    ++start[physical[corners[i]!]! + 1]!;
  for (let p: number = 0; p < identityCount; ++p) start[p + 1]! += start[p]!;
  const cursor: Int32Array = start.slice(0, identityCount);
  const incident: Int32Array = new Int32Array(corners.length);
  for (let i: number = 0; i < corners.length; ++i) {
    const id: number = physical[corners[i]!]!;
    incident[cursor[id]!] = (i / 3) | 0;
    ++cursor[id]!;
  }

  const stamp: Int32Array = new Int32Array(triangleCount).fill(-1);
  const queue: number[] = [];
  const pairTriangle: number[] = [];
  const pairMark: number[] = [];
  const rowSize: Int32Array = new Int32Array(triangleCount + 1);
  // Takes the shares of the nearest point, which nobody reads.
  const shares: Float64Array = new Float64Array(3);
  for (let m: number = 0; m < holding.length; ++m) {
    const cx: number = centres[3 * m]!;
    const cy: number = centres[3 * m + 1]!;
    const cz: number = centres[3 * m + 2]!;
    const limit: number = reach[m]! * reach[m]!;
    const barred: Uint8Array | undefined = closed?.(m);
    queue.length = 0;
    stamp[holding[m]!] = m;
    queue.push(holding[m]!);
    for (let q: number = 0; q < queue.length; ++q) {
      const t: number = queue[q]!;
      pairTriangle.push(t);
      pairMark.push(m);
      ++rowSize[t + 1]!;
      for (let s: number = 0; s < 3; ++s) {
        const id: number = physical[corners[3 * t + s]!]!;
        for (let e: number = start[id]!; e < start[id + 1]!; ++e) {
          const n: number = incident[e]!;
          if (stamp[n] === m) continue;
          stamp[n] = m;
          if (barred !== undefined && barred[n] === 1) continue;
          if (distance2(positions, corners, n, cx, cy, cz, shares) <= limit)
            queue.push(n);
        }
      }
    }
  }
  for (let t: number = 0; t < triangleCount; ++t)
    rowSize[t +
    1]! += rowSize[t]!;
  const offsets: Int32Array = rowSize;
  const fill: Int32Array = offsets.slice(0, triangleCount);
  const marks: Int32Array = new Int32Array(pairMark.length);
  // Marks were visited in ascending order, so each row stays ascending.
  for (let i: number = 0; i < pairMark.length; ++i) {
    const t: number = pairTriangle[i]!;
    marks[fill[t]!] = pairMark[i]!;
    ++fill[t]!;
  }
  return { offsets, marks };
}

/** Squared distance from a point to triangle `t`, square metres. */
function distance2(
  positions: Float64Array,
  corners: Int32Array,
  t: number,
  px: number,
  py: number,
  pz: number,
  shares: Float64Array,
): number {
  const a: number = 3 * corners[3 * t]!;
  const b: number = 3 * corners[3 * t + 1]!;
  const c: number = 3 * corners[3 * t + 2]!;
  return AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
    px,
    py,
    pz,
    positions[a]!,
    positions[a + 1]!,
    positions[a + 2]!,
    positions[b]!,
    positions[b + 1]!,
    positions[b + 2]!,
    positions[c]!,
    positions[c + 1]!,
    positions[c + 2]!,
    shares,
  );
}
