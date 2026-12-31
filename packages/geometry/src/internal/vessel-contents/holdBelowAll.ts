import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IVesselFaces } from "./IVesselFaces";

/**
 * Measure the volume of a room that lies below every one of several planes through one point.
 *
 * Seen from that point the room is the sum of the signed cones over its faces. A face that a plane cuts out
 * goes through the point, so its cone is empty and only the uncut part of each face of the room counts.
 *
 * @param planes Normals, up. Only their directions count.
 * @param point Where all planes meet, in the axes of the room.
 * @param depths Scratch of one number for each plane and vertex.
 * @returns The unit of `volume` of the room.
 */
export function holdBelowAll(
  { vertices, corners, areas, volume }: IVesselFaces,
  planes: readonly IAutoMovieVector3[],
  { x, y, z }: IAutoMovieVector3,
  depths: Float64Array,
): number {
  const count: number = vertices.length / 3;
  let whole: boolean = true;
  for (const [p, plane] of planes.entries()) {
    const height: number = plane.x * x + plane.y * y + plane.z * z;
    let least: number = Infinity;
    let most: number = -Infinity;
    for (let v: number = 0; v < count; ++v) {
      const depth: number =
        height -
        plane.x * vertices[3 * v]! -
        plane.y * vertices[3 * v + 1]! -
        plane.z * vertices[3 * v + 2]!;
      depths[count * p + v] = depth;
      if (depth < least) least = depth;
      if (depth > most) most = depth;
    }
    if (most <= 0) return 0;
    if (least < 0) whole = false;
  }
  if (whole) return volume;

  // A cut keeps some corners and adds one at each change of side, so it at most doubles their number.
  const stride: number = 2 + planes.length;
  let polygon: Float64Array = new Float64Array(3 * stride * (1 << planes.length));
  let next: Float64Array = new Float64Array(polygon.length);
  let held: number = 0;
  for (let t: number = 0; t < corners.length; t += 3) {
    const share: number = shareBelow(t);
    if (share === 0) continue;
    const a: number = 3 * corners[t]!;
    held += share * (
      (vertices[a]! - x) * areas[t]! +
      (vertices[a + 1]! - y) * areas[t + 1]! +
      (vertices[a + 2]! - z) * areas[t + 2]!
    );
  }
  return held / 3;

  /** The share of the area of a triangle that lies below all planes. */
  function shareBelow(t: number): number {
    let uncut: boolean = true;
    for (let p: number = 0; p < planes.length; ++p) {
      const a: number = depths[count * p + corners[t]!]!;
      const b: number = depths[count * p + corners[t + 1]!]!;
      const c: number = depths[count * p + corners[t + 2]!]!;
      if (a <= 0 && b <= 0 && c <= 0) return 0;
      if (a < 0 || b < 0 || c < 0) uncut = false;
    }
    if (uncut) return 1;
    // Two coordinates in which the triangle has half a unit of area, and then its depths.
    for (let side: number = 0; side < 3; ++side) {
      polygon[side * stride] = side === 1 ? 1 : 0;
      polygon[side * stride + 1] = side === 2 ? 1 : 0;
      for (let p: number = 0; p < planes.length; ++p)
        polygon[side * stride + 2 + p] = depths[count * p + corners[t + side]!]!;
    }
    let size: number = 3;
    for (let p: number = 0; p < planes.length; ++p) {
      let kept: number = 0;
      for (let i: number = 0; i < size; ++i) {
        const from: number = i * stride;
        const to: number = ((i + 1) % size) * stride;
        const a: number = polygon[from + 2 + p]!;
        const b: number = polygon[to + 2 + p]!;
        if (a >= 0) {
          for (let k: number = 0; k < stride; ++k)
            next[kept * stride + k] = polygon[from + k]!;
          ++kept;
        }
        if ((a < 0) === (b < 0)) continue;
        const along: number = a / (a - b);
        for (let k: number = 0; k < stride; ++k)
          next[kept * stride + k] =
            polygon[from + k]! + along * (polygon[to + k]! - polygon[from + k]!);
        ++kept;
      }
      [polygon, next] = [next, polygon];
      size = kept;
    }
    let doubled: number = 0;
    for (let i: number = 0; i < size; ++i) {
      const from: number = i * stride;
      const to: number = ((i + 1) % size) * stride;
      doubled += polygon[from]! * polygon[to + 1]! - polygon[to]! * polygon[from + 1]!;
    }
    return Math.max(0, Math.min(1, doubled));
  }
}
