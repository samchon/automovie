import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalHullNearest,
  IAutoMovieVector3,
} from "@automovie/interface";

import { physicalHullFlat } from "./physicalHullFlat";

/*
 * The full-contact signature: the signed distance, surface point and normal.
 */
export function readPhysicalHullFacesPoint(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  p: IAutoMovieVector3,
  details: true,
): IAutoMoviePhysicalHullNearest.IResult;

/*
 * The scalar signature: the signed distance alone, from a hull built once.
 */
export function readPhysicalHullFacesPoint(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  p: IAutoMovieVector3,
  details: false,
): number;

/*
 * Shared proximity computation, including the original full and scalar results.
 */
export function readPhysicalHullFacesPoint(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  p: IAutoMovieVector3,
  details: boolean,
): IAutoMoviePhysicalHullNearest.IResult | number;

/*
 * Compute the original nearest hull point or signed distance.
 */
export function readPhysicalHullFacesPoint(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  p: IAutoMovieVector3,
  details: boolean,
): IAutoMoviePhysicalHullNearest.IResult | number {
  const flat: IAutoMoviePhysicalHullFaces.IFlat = pack(hull);

  // Jolt's GJKClosestPoint keeps its working arrays as members every query
  // reuses (`mY`, `mP`, `mQ`; JoltPhysics 7f019b7,
  // Jolt/Geometry/GJKClosestPoint.h:939-941). The plane distances are written
  // for every face before any is read, and nothing here calls back out, so
  // one buffer serves every direct read.
  if (SCRATCH.length < hull.faces.length)
    SCRATCH = new Float64Array(2 * hull.faces.length);
  return nearest(hull, flat, SCRATCH, p, details);
}

/** Scoped scalar preparation over the same supporting faces. */
export namespace readPhysicalHullFacesPoint {
  /** Reuse the fixed planes and one fully overwritten distance buffer. */
  export function prepare(
    hull: IAutoMoviePhysicalHullFaces.IHull,
  ): (p: IAutoMovieVector3) => number {
    const flat: IAutoMoviePhysicalHullFaces.IFlat = pack(hull);
    const distances: Float64Array = new Float64Array(hull.faces.length);
    return (p: IAutoMovieVector3): number =>
      nearest(hull, flat, distances, p, false);
  }
}

/** Admit the solid and borrow its existing packed supporting faces. */
function pack(
  hull: IAutoMoviePhysicalHullFaces.IHull,
): IAutoMoviePhysicalHullFaces.IFlat {
  if (hull.faces.length === 0) throw new Error("A hull must span a volume");
  return hull.flat ?? physicalHullFlat(hull);
}

/** The scalar specialization skips construction of contact records. */
function nearest(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  flat: IAutoMoviePhysicalHullFaces.IFlat,
  distances: Float64Array,
  p: IAutoMovieVector3,
  details: false,
): number;

/** Same ordered plane and edge tests for direct and prepared reads. */
function nearest(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  flat: IAutoMoviePhysicalHullFaces.IFlat,
  distances: Float64Array,
  p: IAutoMovieVector3,
  details: boolean,
): IAutoMoviePhysicalHullNearest.IResult | number;

function nearest(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  flat: IAutoMoviePhysicalHullFaces.IFlat,
  distances: Float64Array,
  p: IAutoMovieVector3,
  details: boolean,
): IAutoMoviePhysicalHullNearest.IResult | number {
  const planes: number[] = flat.planes;
  const count: number = hull.faces.length;
  const px: number = p.x;
  const py: number = p.y;
  const pz: number = p.z;
  let deepest: number = 0;
  let depth: number = -Infinity;
  for (let f: number = 0; f < count; f++) {
    const d: number =
      planes[4 * f]! * px +
      planes[4 * f + 1]! * py +
      planes[4 * f + 2]! * pz -
      planes[4 * f + 3]!;
    distances[f] = d;
    if (d > depth) {
      depth = d;
      deepest = f;
    }
  }
  const outward: IAutoMovieVector3 = hull.faces[deepest]!.normal;
  if (depth <= 0) {
    if (details === false) return depth;
    return {
      distance: depth,
      point: {
        x: px - depth * outward.x,
        y: py - depth * outward.y,
        z: pz - depth * outward.z,
      },
      normal: outward,
    };
  }
  const edges: number[] = flat.edges;
  let least: number = Infinity;
  let bx: number = 0;
  let by: number = 0;
  let bz: number = 0;
  for (let f: number = 0; f < count; f++) {
    const d: number = distances[f]!;
    if (d <= 0) continue;
    let within: boolean = true;
    for (let e: number = flat.starts[f]!; e < flat.starts[f + 1]!; e++) {
      const o: number = physicalHullFlat.EDGE * e;

      // The projection is on the inner side of a counter clockwise edge.
      if (
        edges[o + 7]! * px +
          edges[o + 8]! * py +
          edges[o + 9]! * pz -
          edges[o + 10]! >=
        0
      )
        continue;
      within = false;
      const fx: number = edges[o]!;
      const fy: number = edges[o + 1]!;
      const fz: number = edges[o + 2]!;
      const ex: number = edges[o + 3]!;
      const ey: number = edges[o + 4]!;
      const ez: number = edges[o + 5]!;
      const along: number = Math.min(
        1,
        Math.max(
          0,
          ((px - fx) * ex + (py - fy) * ey + (pz - fz) * ez) / edges[o + 6]!,
        ),
      );
      const cx: number = fx + ex * along;
      const cy: number = fy + ey * along;
      const cz: number = fz + ez * along;
      const gap: number =
        (px - cx) * (px - cx) + (py - cy) * (py - cy) + (pz - cz) * (pz - cz);
      if (gap < least) {
        least = gap;
        bx = cx;
        by = cy;
        bz = cz;
      }
    }
    if (within) {
      const n: IAutoMovieVector3 = hull.faces[f]!.normal;
      if (details === false) return d;
      return {
        distance: d,
        point: { x: px - d * n.x, y: py - d * n.y, z: pz - d * n.z },
        normal: d > hull.tolerance ? { x: n.x, y: n.y, z: n.z } : outward,
      };
    }
  }
  const best: number = Math.sqrt(least);
  if (details === false) return best;
  return {
    distance: best,
    point: { x: bx, y: by, z: bz },
    normal:
      best > hull.tolerance
        ? { x: (px - bx) / best, y: (py - by) / best, z: (pz - bz) / best }
        : outward,
  };
}

/*
 * The plane distances of a direct read, grown to the largest hull read.
 */
let SCRATCH: Float64Array = new Float64Array(64);
