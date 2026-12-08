import type { IAutoMovieVector3 } from "@automovie/interface";

import { crossDifferenceInto } from "../../vectors/vector3/crossDifferenceInto";
import { dot } from "../../vectors/vector3/dot";
import { length } from "../../vectors/vector3/length";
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
  const raw: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  crossDifferenceInto(raw, points[i]!, points[j]!, points[k]!);
  const area: number = length(raw);

  // Collinear or coincident triples span no plane.
  if (area <= minimumArea) return null;
  const reciprocal: number = 1 / area;
  const normal: IAutoMovieVector3 = {
    x: raw.x * reciprocal,
    y: raw.y * reciprocal,
    z: raw.z * reciprocal,
  };
  let offset: number = dot(normal, points[i]!);
  let front: boolean = false;
  let back: boolean = false;
  for (const p of points) {
    const d: number = dot(normal, p) - offset;
    if (d > tolerance) front = true;
    else if (d < -tolerance) back = true;
    if (front && back) return null;
  }

  // Points on neither side: the whole set is flat and encloses no volume.
  if (front === back) return null;
  if (front) {
    normal.x *= -1;
    normal.y *= -1;
    normal.z *= -1;
    offset = -offset;
  }
  let covering: boolean = false;
  const member: boolean[] = points.map(
    (p: IAutoMovieVector3, index: number): boolean => {
      const included: boolean = dot(normal, p) - offset >= -tolerance;
      if (included && index !== i && index !== j && index !== k)
        covering = true;
      return included;
    },
  );
  return {
    triple: [i, j, k],
    normal,
    offset,
    member,
    covering: covering || !member[i] || !member[j] || !member[k],
  };
}
