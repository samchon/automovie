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
  const count: number = points.length;
  const minimumArea: number = tolerance * extent;
  const found: IPhysicalHullPlane[] = [];
  const foundByVertex: IPhysicalHullPlane[][] = Array.from(
    { length: count },
    (): IPhysicalHullPlane[] => [],
  );
  for (let at: number = 0; at < triangles.length; at += 3) {
    let i: number = triangles[at]!;
    let j: number = triangles[at + 1]!;
    let k: number = triangles[at + 2]!;
    if (i > j) {
      const tmp: number = i;
      i = j;
      j = tmp;
    }
    if (j > k) {
      const tmp: number = j;
      j = k;
      k = tmp;
    }
    if (i > j) {
      const tmp: number = i;
      i = j;
      j = tmp;
    }
    const incident: IPhysicalHullPlane[] = foundByVertex[i]!;
    let covered: boolean = false;
    for (let p: number = 0; p < incident.length; ++p) {
      const existing: IPhysicalHullPlane = incident[p]!;
      if (existing.member[j] && existing.member[k]) {
        covered = true;
        break;
      }
    }
    if (covered) continue;
    let plane: IPhysicalHullPlane | null = readSupportingPhysicalHullPlane(
      points,
      i,
      j,
      k,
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
    // A 3-point face (`!plane.covering`) already owns its unique earliest triple.
    if (plane.covering) {
      for (let pass: number = 0; pass < 8; pass++) {
        const first: IPhysicalHullPlane = readEarliestPhysicalHullPlane(
          points,
          plane,
          minimumArea,
          tolerance,
        );
        if (first === plane) break;
        plane = first;
        if (!plane.covering) break;
      }
    }
    const chosen: IPhysicalHullPlane = plane;
    const t0: number = chosen.triple[0];
    const t1: number = chosen.triple[1];
    const t2: number = chosen.triple[2];
    const bucket: IPhysicalHullPlane[] = foundByVertex[t0]!;
    let duplicate: boolean = false;
    for (let p: number = 0; p < bucket.length; ++p) {
      const other: IPhysicalHullPlane = bucket[p]!;
      if (
        other.triple[0] === t0 &&
        other.triple[1] === t1 &&
        other.triple[2] === t2
      ) {
        duplicate = true;
        break;
      }
    }
    if (!duplicate) {
      found.push(chosen);
      const members: readonly number[] = chosen.indices;
      for (let m: number = 0; m < members.length; ++m)
        foundByVertex[members[m]!]!.push(chosen);
    }
  }
  found.sort(
    (a: IPhysicalHullPlane, b: IPhysicalHullPlane): number =>
      a.triple[0] - b.triple[0] ||
      a.triple[1] - b.triple[1] ||
      a.triple[2] - b.triple[2],
  );
  const accepted: IPhysicalHullPlane[] = [];
  const acceptedCoveringByVertex: IPhysicalHullPlane[][] = Array.from(
    { length: count },
    (): IPhysicalHullPlane[] => [],
  );
  const acceptedByVertex: number[][] | undefined = carried
    ? Array.from({ length: count }, (): number[] => [])
    : undefined;
  const result: IPhysicalHullPlaneResult = { triples: [], faces: [] };
  const loop: ReturnType<typeof preparePhysicalHullLoop> =
    preparePhysicalHullLoop(points);
  for (let p: number = 0; p < found.length; ++p) {
    const plane: IPhysicalHullPlane = found[p]!;
    const [i, j, k]: [number, number, number] = plane.triple;
    const coveringAtI: IPhysicalHullPlane[] = acceptedCoveringByVertex[i]!;
    let held: boolean = false;
    for (let c: number = 0; c < coveringAtI.length; ++c) {
      const earlier: IPhysicalHullPlane = coveringAtI[c]!;
      if (earlier.member[j] && earlier.member[k]) {
        held = true;
        break;
      }
    }
    if (held) continue;
    const acceptedIndex: number = accepted.length;
    accepted.push(plane);
    if (plane.covering) {
      const members: readonly number[] = plane.indices;
      for (let m: number = 0; m < members.length; ++m)
        acceptedCoveringByVertex[members[m]!]!.push(plane);
    }
    if (acceptedByVertex !== undefined) {
      const members: readonly number[] = plane.indices;
      for (let m: number = 0; m < members.length; ++m)
        acceptedByVertex[members[m]!]!.push(acceptedIndex);
    }
    result.triples.push(i, j, k);
    result.faces.push({
      normal: plane.normal,
      offset: plane.offset,
      loop: loop(plane.member, plane.normal, plane.indices),
    });
  }
  if (!carried) return result;

  // Every boundary edge must lie on a second face, or a face is missing.
  for (let at: number = 0; at < accepted.length; at++) {
    const faceLoop: number[] = result.faces[at]!.loop;
    for (let e: number = 0; e < faceLoop.length; e++) {
      const from: number = faceLoop[e]!;
      const to: number = faceLoop[(e + 1) % faceLoop.length]!;
      const candidates: number[] = acceptedByVertex![from]!;
      let shared: boolean = false;
      for (let c: number = 0; c < candidates.length; ++c) {
        const index: number = candidates[c]!;
        if (index !== at && accepted[index]!.member[to]) {
          shared = true;
          break;
        }
      }
      if (!shared) return null;
    }
  }
  return accepted.length === 0 ? null : result;
}
