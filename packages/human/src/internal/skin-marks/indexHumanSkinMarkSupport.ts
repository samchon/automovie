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
 * Triangle distances use the closest point on a triangle of Ericson (2005,
 * "Real-Time Collision Detection", 5.1.5); a zero-area triangle measures to
 * its nearest edge (5.1.2).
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
          if (distance2(positions, corners, n, cx, cy, cz) <= limit)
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
): number {
  const a: number = 3 * corners[3 * t]!;
  const b: number = 3 * corners[3 * t + 1]!;
  const c: number = 3 * corners[3 * t + 2]!;
  const ax: number = positions[a]!;
  const ay: number = positions[a + 1]!;
  const az: number = positions[a + 2]!;
  const bx: number = positions[b]!;
  const by: number = positions[b + 1]!;
  const bz: number = positions[b + 2]!;
  const cx: number = positions[c]!;
  const cy: number = positions[c + 1]!;
  const cz: number = positions[c + 2]!;
  const abx: number = bx - ax;
  const aby: number = by - ay;
  const abz: number = bz - az;
  const acx: number = cx - ax;
  const acy: number = cy - ay;
  const acz: number = cz - az;
  const d1: number = abx * (px - ax) + aby * (py - ay) + abz * (pz - az);
  const d2: number = acx * (px - ax) + acy * (py - ay) + acz * (pz - az);
  if (d1 <= 0 && d2 <= 0) return squared(px - ax, py - ay, pz - az);
  const d3: number = abx * (px - bx) + aby * (py - by) + abz * (pz - bz);
  const d4: number = acx * (px - bx) + acy * (py - by) + acz * (pz - bz);
  if (d3 >= 0 && d4 <= d3) return squared(px - bx, py - by, pz - bz);
  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0 && d1 - d3 > 0) {
    const v: number = d1 / (d1 - d3);
    return squared(px - ax - v * abx, py - ay - v * aby, pz - az - v * abz);
  }
  const d5: number = abx * (px - cx) + aby * (py - cy) + abz * (pz - cz);
  const d6: number = acx * (px - cx) + acy * (py - cy) + acz * (pz - cz);
  if (d6 >= 0 && d5 <= d6) return squared(px - cx, py - cy, pz - cz);
  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0 && d2 - d6 > 0) {
    const w: number = d2 / (d2 - d6);
    return squared(px - ax - w * acx, py - ay - w * acy, pz - az - w * acz);
  }
  const va: number = d3 * d6 - d5 * d4;
  const span: number = d4 - d3 + (d5 - d6);
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0 && span > 0) {
    const w: number = (d4 - d3) / span;
    return squared(
      px - bx - w * (cx - bx),
      py - by - w * (cy - by),
      pz - bz - w * (cz - bz),
    );
  }
  const total: number = va + vb + vc;
  if (total > 0) {
    const v: number = vb / total;
    const w: number = vc / total;
    return squared(
      px - ax - v * abx - w * acx,
      py - ay - v * aby - w * acy,
      pz - az - v * abz - w * acz,
    );
  }
  // A zero-area triangle is its three edges.
  const ab: number = segment2(ax, ay, az, bx, by, bz, px, py, pz);
  const bc: number = segment2(bx, by, bz, cx, cy, cz, px, py, pz);
  const ca: number = segment2(cx, cy, cz, ax, ay, az, px, py, pz);
  return ab < bc ? (ab < ca ? ab : ca) : bc < ca ? bc : ca;
}

/** Squared distance from a point to segment `ab`, square metres. */
function segment2(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  px: number,
  py: number,
  pz: number,
): number {
  const dx: number = bx - ax;
  const dy: number = by - ay;
  const dz: number = bz - az;
  const length2: number = dx * dx + dy * dy + dz * dz;
  let t: number =
    length2 > 0
      ? ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / length2
      : 0;
  t = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return squared(px - ax - t * dx, py - ay - t * dy, pz - az - t * dz);
}

/** Squared length of a vector. */
function squared(x: number, y: number, z: number): number {
  return x * x + y * y + z * z;
}
