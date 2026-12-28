import type { IVesselCut } from "./IVesselCut";

/**
 * Cut a closed surface at a plane and close what lies below with a lid.
 *
 * The lid is a fan about the middle of the cut. A cut of several separate or strongly bent outlines would
 * need more, which the inside of a vessel does not have.
 *
 * @param triangles Nine numbers each, outward, in metres.
 * @param normal Unit normal of the plane, up.
 * @param height Where the plane crosses its normal through the origin, metres.
 */
export function cutBelow(
  triangles: ArrayLike<number>,
  [nx, ny, nz]: readonly number[],
  height: number,
): IVesselCut {
  const n0: number = nx!;
  const n1: number = ny!;
  const n2: number = nz!;
  const walls: number[] = [];
  const edges: number[] = [];
  const kx: Float64Array = new Float64Array(4);
  const ky: Float64Array = new Float64Array(4);
  const kz: Float64Array = new Float64Array(4);
  for (let at: number = 0; at < triangles.length; at += 9) {
    const x0: number = triangles[at]!;
    const y0: number = triangles[at + 1]!;
    const z0: number = triangles[at + 2]!;
    const x1: number = triangles[at + 3]!;
    const y1: number = triangles[at + 4]!;
    const z1: number = triangles[at + 5]!;
    const x2: number = triangles[at + 6]!;
    const y2: number = triangles[at + 7]!;
    const z2: number = triangles[at + 8]!;
    const d0: number = n0 * x0 + n1 * y0 + n2 * z0 - height;
    const d1: number = n0 * x1 + n1 * y1 + n2 * z1 - height;
    const d2: number = n0 * x2 + n1 * y2 + n2 * z2 - height;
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
      const share: number = d0 / (d0 - d1);
      kx[keptCount] = x0 + share * (x1 - x0);
      ky[keptCount] = y0 + share * (y1 - y0);
      kz[keptCount] = z0 + share * (z1 - z0);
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
      const share: number = d1 / (d1 - d2);
      kx[keptCount] = x1 + share * (x2 - x1);
      ky[keptCount] = y1 + share * (y2 - y1);
      kz[keptCount] = z1 + share * (z2 - z1);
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
      const share: number = d2 / (d2 - d0);
      kx[keptCount] = x2 + share * (x0 - x2);
      ky[keptCount] = y2 + share * (y0 - y2);
      kz[keptCount] = z2 + share * (z0 - z2);
      ++keptCount;
    }
    for (let k: number = 2; k < keptCount; ++k) {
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
    if (leave >= 0) {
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
  const edgePts: number = edges.length / 3;
  let mx: number = 0;
  let my: number = 0;
  let mz: number = 0;
  for (let i: number = 0; i < edges.length; i += 3) {
    mx += edges[i]!;
    my += edges[i + 1]!;
    mz += edges[i + 2]!;
  }
  mx /= edgePts;
  my /= edgePts;
  mz /= edgePts;
  const lid: Float64Array = new Float64Array((edges.length / 6) * 9);
  for (let at: number = 0, out: number = 0; at < edges.length; at += 6, out += 9) {
    lid[out] = mx;
    lid[out + 1] = my;
    lid[out + 2] = mz;
    lid[out + 3] = edges[at]!;
    lid[out + 4] = edges[at + 1]!;
    lid[out + 5] = edges[at + 2]!;
    lid[out + 6] = edges[at + 3]!;
    lid[out + 7] = edges[at + 4]!;
    lid[out + 8] = edges[at + 5]!;
  }
  return { walls: Float64Array.from(walls), lid };
}
