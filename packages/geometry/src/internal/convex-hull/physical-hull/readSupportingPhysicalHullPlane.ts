import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalHullPlane } from "./IPhysicalHullPlane";

/**
 * Read the plane through three points when it supports the hull.
 *
 * Gives its outward unit normal, offset and member points. Null when the
 * triple is collinear or points lie on both sides, or on neither.
 *
 * @param points The hull's points.
 * @param i The first index of the triple.
 * @param j The second index of the triple.
 * @param k The third index of the triple.
 * @param minimumArea The doubled triangle area below which no plane exists.
 * @param tolerance The distance within which a point lies on the plane.
 * @returns The supporting plane, or `null`.
 */
export function readSupportingPhysicalHullPlane(
  points: readonly IAutoMovieVector3[],
  i: number,
  j: number,
  k: number,
  minimumArea: number,
  tolerance: number,
): IPhysicalHullPlane | null {
  const pi: IAutoMovieVector3 = points[i]!;
  const pj: IAutoMovieVector3 = points[j]!;
  const pk: IAutoMovieVector3 = points[k]!;
  const ax: number = pj.x - pi.x;
  const ay: number = pj.y - pi.y;
  const az: number = pj.z - pi.z;
  const bx: number = pk.x - pi.x;
  const by: number = pk.y - pi.y;
  const bz: number = pk.z - pi.z;
  const rx: number = ay * bz - az * by;
  const ry: number = az * bx - ax * bz;
  const rz: number = ax * by - ay * bx;
  const areaSq: number = rx * rx + ry * ry + rz * rz;
  const area: number =
    areaSq > 1e-290 && areaSq < 1e290
      ? Math.sqrt(areaSq)
      : Math.hypot(rx, ry, rz);

  // Collinear or coincident triples span no plane.
  if (area <= minimumArea) return null;
  const reciprocal: number = 1 / area;
  let nx: number = rx * reciprocal;
  let ny: number = ry * reciprocal;
  let nz: number = rz * reciprocal;
  let offset: number = nx * pi.x + ny * pi.y + nz * pi.z;
  let front: boolean = false;
  let back: boolean = false;
  const count: number = points.length;
  const indices: number[] = [];
  let covering: boolean = false;
  // Since unary negation is exact in IEEE-754, a point lies on a supporting
  // plane iff |dot(normal, p) - offset| <= tolerance regardless of orientation.
  for (let index: number = 0; index < count; ++index) {
    const p: IAutoMovieVector3 = points[index]!;
    const d: number = nx * p.x + ny * p.y + nz * p.z - offset;
    if (d > tolerance) {
      front = true;
      if (back) return null;
    } else if (d < -tolerance) {
      back = true;
      if (front) return null;
    } else {
      indices.push(index);
      if (index !== i && index !== j && index !== k) covering = true;
    }
  }

  // Points on neither side: the whole set is flat and encloses no volume.
  if (front === back) return null;
  if (front) {
    nx = -nx;
    ny = -ny;
    nz = -nz;
    offset = -offset;
  }
  const member: boolean[] = new Array<boolean>(count).fill(false);
  for (let at: number = 0; at < indices.length; ++at)
    member[indices[at]!] = true;
  return {
    triple: [i, j, k],
    normal: { x: nx, y: ny, z: nz },
    offset,
    member,
    indices,
    covering: covering || !member[i] || !member[j] || !member[k],
  };
}
