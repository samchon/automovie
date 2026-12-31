import type { IVesselCut } from "./IVesselCut";
import { cutVesselLid } from "./cutVesselLid";

/**
 * Cut a closed surface at a plane and close what lies below with a lid.
 *
 * The directed border closes the cut, with a fan when its centre sees the whole rim.
 *
 * @param triangles Nine numbers each, outward, in metres.
 * @param normal Unit normal of the plane, up.
 * @param height Where the plane crosses its normal through the origin, metres.
 */
export function cutBelow(
  triangles: ArrayLike<number>,
  [nx, ny, nz]: readonly number[],
  height: number,
  corners?: Int32Array,
  offsets?: Float64Array,
): IVesselCut {
  const n0: number = nx!;
  const n1: number = ny!;
  const n2: number = nz!;
  const walls: number[] = [];
  const edges: number[] = [];
  const kx: Float64Array = new Float64Array(4);
  const ky: Float64Array = new Float64Array(4);
  const kz: Float64Array = new Float64Array(4);
  if (offsets !== undefined)
    for (let v: number = 0; v < offsets.length; ++v)
      offsets[v] = n0 * triangles[3 * v]! + n1 * triangles[3 * v + 1]! +
        n2 * triangles[3 * v + 2]! - height;
  const count: number = corners?.length ?? triangles.length / 3;
  for (let i: number = 0; i < count; i += 3) {
    const p: number = 3 * (corners ? corners[i]! : i);
    const q: number = 3 * (corners ? corners[i + 1]! : i + 1);
    const r: number = 3 * (corners ? corners[i + 2]! : i + 2);
    if (offsets !== undefined && offsets[p / 3]! >= 0 &&
        offsets[q / 3]! >= 0 && offsets[r / 3]! >= 0) continue;
    const x0: number = triangles[p]!;
    const y0: number = triangles[p + 1]!;
    const z0: number = triangles[p + 2]!;
    const x1: number = triangles[q]!;
    const y1: number = triangles[q + 1]!;
    const z1: number = triangles[q + 2]!;
    const x2: number = triangles[r]!;
    const y2: number = triangles[r + 1]!;
    const z2: number = triangles[r + 2]!;
    const d0: number = offsets?.[p / 3] ?? (n0 * x0 + n1 * y0 + n2 * z0 - height);
    const d1: number = offsets?.[q / 3] ?? (n0 * x1 + n1 * y1 + n2 * z1 - height);
    const d2: number = offsets?.[r / 3] ?? (n0 * x2 + n1 * y2 + n2 * z2 - height);
    const b0: boolean = d0 < 0;
    const b1: boolean = d1 < 0;
    const b2: boolean = d2 < 0;
    if (!b0 && !b1 && !b2) continue;
    if (b0 && b1 && b2) {
      walls.push(x0, y0, z0, x1, y1, z1, x2, y2, z2);
      continue;
    }
    let keptCount: number = 0;
    let leave: number = -1;
    let enter: number = -1;
    // Edge 0 -> 1
    if (b0) {
      kx[keptCount] = x0;
      ky[keptCount] = y0;
      kz[keptCount] = z0;
      ++keptCount;
    }
    if (b0 !== b1) {
      if (b0) leave = keptCount;
      else enter = keptCount;
      // Interpolate from the outside on both incident faces for identical shared vertices.
      const share: number = b0 ? d1 / (d1 - d0) : d0 / (d0 - d1);
      kx[keptCount] = b0 ? x1 + share * (x0 - x1) : x0 + share * (x1 - x0);
      ky[keptCount] = b0 ? y1 + share * (y0 - y1) : y0 + share * (y1 - y0);
      kz[keptCount] = b0 ? z1 + share * (z0 - z1) : z0 + share * (z1 - z0);
      ++keptCount;
    }
    // Edge 1 -> 2
    if (b1) {
      kx[keptCount] = x1;
      ky[keptCount] = y1;
      kz[keptCount] = z1;
      ++keptCount;
    }
    if (b1 !== b2) {
      if (b1) leave = keptCount;
      else enter = keptCount;
      const share: number = b1 ? d2 / (d2 - d1) : d1 / (d1 - d2);
      kx[keptCount] = b1 ? x2 + share * (x1 - x2) : x1 + share * (x2 - x1);
      ky[keptCount] = b1 ? y2 + share * (y1 - y2) : y1 + share * (y2 - y1);
      kz[keptCount] = b1 ? z2 + share * (z1 - z2) : z1 + share * (z2 - z1);
      ++keptCount;
    }
    // Edge 2 -> 0
    if (b2) {
      kx[keptCount] = x2;
      ky[keptCount] = y2;
      kz[keptCount] = z2;
      ++keptCount;
    }
    if (b2 !== b0) {
      if (b2) leave = keptCount;
      else enter = keptCount;
      const share: number = b2 ? d0 / (d0 - d2) : d2 / (d2 - d0);
      kx[keptCount] = b2 ? x0 + share * (x2 - x0) : x2 + share * (x0 - x2);
      ky[keptCount] = b2 ? y0 + share * (y2 - y0) : y2 + share * (y0 - y2);
      kz[keptCount] = b2 ? z0 + share * (z2 - z0) : z2 + share * (z0 - z2);
      ++keptCount;
    }
    for (let k: number = 2; k < keptCount; ++k) {
      if (same(0, k - 1) || same(k - 1, k) || same(k, 0)) continue;
      walls.push(
        kx[0]!,
        ky[0]!,
        kz[0]!,
        kx[k - 1]!,
        ky[k - 1]!,
        kz[k - 1]!,
        kx[k]!,
        ky[k]!,
        kz[k]!,
      );
    }
    // Seen from above, the lid lies to the left of the way from the entry to the exit.
    if (leave >= 0 && !same(leave, enter)) {
      edges.push(
        kx[enter]!,
        ky[enter]!,
        kz[enter]!,
        kx[leave]!,
        ky[leave]!,
        kz[leave]!,
      );
    }
  }
  return { walls: Float64Array.from(walls), lid: cutVesselLid(edges, n0, n1, n2) };

  function same(a: number, b: number): boolean {
    return kx[a] === kx[b] && ky[a] === ky[b] && kz[a] === kz[b];
  }
}
