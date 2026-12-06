import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalHullPlane } from "./IPhysicalHullPlane";
import type { IPhysicalHullPlaneResult } from "./IPhysicalHullPlaneResult";
import { preparePhysicalHullLoop } from "./preparePhysicalHullLoop";
import { readEarliestPhysicalHullPlane } from "./readEarliestPhysicalHullPlane";
import { readSupportingPhysicalHullPlane } from "./readSupportingPhysicalHullPlane";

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
  const found: IPhysicalHullPlane[] = [];
  for (let at: number = 0; at < triangles.length; at += 3) {
    const [i, j, k]: number[] = [
      triangles[at]!,
      triangles[at + 1]!,
      triangles[at + 2]!,
    ].sort((a: number, b: number): number => a - b);
    if (
      found.some(
        (plane: IPhysicalHullPlane): boolean =>
          plane.member[i!]! && plane.member[j!]! && plane.member[k!]!,
      )
    )
      continue;
    let plane: IPhysicalHullPlane | null = readSupportingPhysicalHullPlane(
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
      const first: IPhysicalHullPlane = readEarliestPhysicalHullPlane(
        points,
        plane,
        minimumArea,
        tolerance,
      );
      if (first === plane) break;
      plane = first;
    }
    const chosen: IPhysicalHullPlane = plane;
    if (
      !found.some(
        (other: IPhysicalHullPlane): boolean =>
          other.triple[0] === chosen.triple[0] &&
          other.triple[1] === chosen.triple[1] &&
          other.triple[2] === chosen.triple[2],
      )
    )
      found.push(chosen);
  }
  found.sort(
    (a: IPhysicalHullPlane, b: IPhysicalHullPlane): number =>
      a.triple[0] - b.triple[0] ||
      a.triple[1] - b.triple[1] ||
      a.triple[2] - b.triple[2],
  );
  const accepted: IPhysicalHullPlane[] = [];
  const result: IPhysicalHullPlaneResult = { triples: [], faces: [] };
  const loop: ReturnType<typeof preparePhysicalHullLoop> =
    preparePhysicalHullLoop(points);
  for (const plane of found) {
    const [i, j, k]: [number, number, number] = plane.triple;
    if (
      accepted.some(
        (earlier: IPhysicalHullPlane): boolean =>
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
          (other: IPhysicalHullPlane, index: number): boolean =>
            index !== at && other.member[from]! && other.member[to]!,
        )
      )
        return null;
    }
  }
  return accepted.length === 0 ? null : result;
}
