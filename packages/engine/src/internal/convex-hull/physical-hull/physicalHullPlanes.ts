import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type { IPhysicalHullPlaneResult } from "./IPhysicalHullPlaneResult";
import { preparePhysicalHullLoop } from "./preparePhysicalHullLoop";

/**
 * Read a convex hull's faces from triangles that name its planes.
 *
 * Each plane is reread from the first ascending index triple of its points, so
 * it does not depend on the naming triangle. A plane is kept when every point
 * lies on or behind it within the tolerance; a face an earlier face holds is
 * dropped. Faces follow their first triples' scan order.
 *
 * Candidates `carried` from another point set must support every point and
 * close a surface; otherwise `null` is returned and the caller searches.
 */
export function physicalHullPlanes(
  points: readonly IAutoMovieVector3[],
  extent: number,
  tolerance: number,
  triangles: readonly number[],
  carried: boolean,
): IPhysicalHullPlaneResult | null {
  const minimumArea: number = tolerance * extent;
  const found: IPlane[] = [];
  for (let at: number = 0; at < triangles.length; at += 3) {
    const [i, j, k]: number[] = [
      triangles[at]!,
      triangles[at + 1]!,
      triangles[at + 2]!,
    ].sort((a: number, b: number): number => a - b);
    if (
      found.some(
        (plane: IPlane): boolean =>
          plane.member[i!]! && plane.member[j!]! && plane.member[k!]!,
      )
    )
      continue;
    let plane: IPlane | null = supporting(
      points,
      i!,
      j!,
      k!,
      minimumArea,
      tolerance,
    );
    if (plane === null) {
      // A carried face that no longer supports the points is no face here.
      if (carried) return null;
      continue;
    }

    // The first triple on the plane may itself hold points the triangle's
    // plane missed by the tolerance, so it is sought again until it stays.
    for (let pass: number = 0; pass < 8; pass++) {
      const first: IPlane = earliest(points, plane, minimumArea, tolerance);
      if (first === plane) break;
      plane = first;
    }
    const chosen: IPlane = plane;
    if (
      !found.some(
        (other: IPlane): boolean =>
          other.triple[0] === chosen.triple[0] &&
          other.triple[1] === chosen.triple[1] &&
          other.triple[2] === chosen.triple[2],
      )
    )
      found.push(chosen);
  }
  found.sort(
    (a: IPlane, b: IPlane): number =>
      a.triple[0] - b.triple[0] ||
      a.triple[1] - b.triple[1] ||
      a.triple[2] - b.triple[2],
  );
  const accepted: IPlane[] = [];
  const result: IPhysicalHullPlaneResult = { triples: [], faces: [] };
  const loop: ReturnType<typeof preparePhysicalHullLoop> =
    preparePhysicalHullLoop(points);
  for (const plane of found) {
    const [i, j, k]: [number, number, number] = plane.triple;
    if (
      accepted.some(
        (earlier: IPlane): boolean =>
          earlier.covering &&
          earlier.member[i]! &&
          earlier.member[j]! &&
          earlier.member[k]!,
      )
    )
      continue;
    accepted.push(plane);
    result.triples.push(i, j, k);
    result.faces.push({
      normal: plane.normal,
      offset: plane.offset,
      loop: loop(plane.member, plane.normal),
    });
  }
  if (!carried) return result;

  // Every boundary edge must lie on a second face, or a face is missing.
  for (let at: number = 0; at < accepted.length; at++) {
    const loop: number[] = result.faces[at]!.loop;
    for (let e: number = 0; e < loop.length; e++) {
      const from: number = loop[e]!;
      const to: number = loop[(e + 1) % loop.length]!;
      if (
        !accepted.some(
          (other: IPlane, index: number): boolean =>
            index !== at && other.member[from]! && other.member[to]!,
        )
      )
        return null;
    }
  }
  return accepted.length === 0 ? null : result;
}

/** One supporting plane with the triple it was read from. */
interface IPlane {
  /** The triple's indices, ascending. */
  triple: [number, number, number];

  /** Outward unit normal. */
  normal: IAutoMovieVector3;

  /** The plane's distance from the origin along the normal. */
  offset: number;

  /** Whether each point lies on the plane within the tolerance. */
  member: boolean[];

  /** Whether the membership can hold a triple other than its own. */
  covering: boolean;
}

/**
 * Read the plane through three points when it supports the hull.
 *
 * Gives its outward unit normal, offset and member points. Null when the
 * triple is collinear or points lie on both sides, or on neither.
 */
function supporting(
  points: readonly IAutoMovieVector3[],
  i: number,
  j: number,
  k: number,
  minimumArea: number,
  tolerance: number,
): IPlane | null {
  const raw: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  AutoMovieEngineVector3.crossDifferenceInto(
    raw,
    points[i]!,
    points[j]!,
    points[k]!,
  );
  const area: number = AutoMovieEngineVector3.length(raw);

  // Collinear or coincident triples span no plane.
  if (area <= minimumArea) return null;
  const reciprocal: number = 1 / area;
  const normal: IAutoMovieVector3 = {
    x: raw.x * reciprocal,
    y: raw.y * reciprocal,
    z: raw.z * reciprocal,
  };
  let offset: number = AutoMovieEngineVector3.dot(normal, points[i]!);
  let front: boolean = false;
  let back: boolean = false;
  for (const p of points) {
    const d: number = AutoMovieEngineVector3.dot(normal, p) - offset;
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
      const included: boolean =
        AutoMovieEngineVector3.dot(normal, p) - offset >= -tolerance;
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

/**
 * Read the supporting plane of a face's first triple in index order.
 *
 * That is the triple a scan of every triple would meet first on the face;
 * the plane itself when its own triple is that one.
 */
function earliest(
  points: readonly IAutoMovieVector3[],
  plane: IPlane,
  minimumArea: number,
  tolerance: number,
): IPlane {
  const on: number[] = [];
  plane.member.forEach((included: boolean, index: number): void => {
    if (included) on.push(index);
  });
  for (let a: number = 0; a < on.length; a++)
    for (let b: number = a + 1; b < on.length; b++)
      for (let c: number = b + 1; c < on.length; c++) {
        if (
          on[a] === plane.triple[0] &&
          on[b] === plane.triple[1] &&
          on[c] === plane.triple[2]
        )
          return plane;
        const found: IPlane | null = supporting(
          points,
          on[a]!,
          on[b]!,
          on[c]!,
          minimumArea,
          tolerance,
        );
        if (found !== null) return found;
      }
  return plane;
}
