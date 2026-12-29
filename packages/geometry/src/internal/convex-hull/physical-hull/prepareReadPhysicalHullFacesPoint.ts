import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalHullNearest,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { segmentShare } from "../../segment-geometry/segmentShare";
import { physicalHullFlat } from "./physicalHullFlat";
import { physicalHullFlatEdgeStride } from "./physicalHullFlatEdgeStride";

/** Full-contact signature: signed distance, surface point and normal. */
export function prepareReadPhysicalHullFacesPoint(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  details: true,
): (p: IAutoMovieVector3) => IAutoMoviePhysicalHullNearest.IResult;

/** Scalar signature: the signed distance alone. */
export function prepareReadPhysicalHullFacesPoint(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  details: false,
): (p: IAutoMovieVector3) => number;

/** Shared signature returning either the full or the scalar result. */
export function prepareReadPhysicalHullFacesPoint(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  details: boolean,
): (p: IAutoMovieVector3) => IAutoMoviePhysicalHullNearest.IResult | number;

/** Prepare a reader of a point's nearest hull point or signed distance. */
export function prepareReadPhysicalHullFacesPoint(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  details: boolean,
): (p: IAutoMovieVector3) => IAutoMoviePhysicalHullNearest.IResult | number {
  // The solid is admitted where it is read.
  if (hull.faces.length === 0)
    return () => {
    throw new Error("A hull must span a volume");
  };
  return prepareNearest(hull, hull.flat ?? physicalHullFlat(hull), details);
}

/** Same ordered plane and edge tests for both results. */
function prepareNearest(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  flat: IAutoMoviePhysicalHullFaces.IFlat,
  details: boolean,
): (p: IAutoMovieVector3) => IAutoMoviePhysicalHullNearest.IResult | number {
  const count: number = hull.faces.length;
  const planes: readonly number[] = flat.planes;
  const edges: readonly number[] = flat.edges;
  const starts: readonly number[] = flat.starts;
  let sharedDistances: Float64Array | undefined = new Float64Array(count);
  if (details === false) {
    return (p: IAutoMovieVector3): number => {
      const borrowed: Float64Array | undefined = sharedDistances;
      sharedDistances = undefined;
      const distances: Float64Array =
        borrowed !== undefined && borrowed.length >= count
          ? borrowed
          : new Float64Array(count);
      try {
        const px: number = p.x;
        const py: number = p.y;
        const pz: number = p.z;
        let deepest: number = 0;
        let depth: number = -Infinity;
        for (let f: number = 0, pi: number = 0; f < count; ++f, pi += 4) {
          const d: number =
            planes[pi]! * px +
            planes[pi + 1]! * py +
            planes[pi + 2]! * pz -
            planes[pi + 3]!;
          distances[f] = d;
          if (d > depth) {
            depth = d;
            deepest = f;
          }
        }
        if (depth <= 0) return depth;
        let least: number = Infinity;
        let leastDist: number = Infinity;
        // Test the deepest exterior face first: when the orthogonal projection
        // lands inside it, no other face needs to be visited; otherwise its
        // edges establish a tight upper bound that prunes faces with d >= leastDist
        // without squaring overflow above 1e154.
        for (let pass: number = -1; pass < count; ++pass) {
          const f: number = pass < 0 ? deepest : pass;
          if (pass === deepest) continue;
          const d: number = distances[f]!;
          if (d <= 0 || d >= leastDist) continue;
          let within: boolean = true;
          const end: number = starts[f + 1]!;
          for (
            let e: number = starts[f]!,
              o: number = physicalHullFlatEdgeStride * e;
            e < end;
            ++e, o += physicalHullFlatEdgeStride
          ) {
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
            const along: number = segmentShare(
              (px - fx) * ex + (py - fy) * ey + (pz - fz) * ez,
              edges[o + 6]!,
            );
            const dx: number = px - (fx + ex * along);
            const dy: number = py - (fy + ey * along);
            const dz: number = pz - (fz + ez * along);
            const gap: number = dx * dx + dy * dy + dz * dz;
            // Squaring differences above ~1e154 overflows `gap` to Infinity.
            if (gap < least) {
              least = gap;
              leastDist = Math.sqrt(gap);
            } else if (gap === Infinity) {
              const dist: number = hypotBinary64(dx, dy, dz);
              if (dist < leastDist) leastDist = dist;
            }
          }
          if (within) return d;
        }
        return leastDist;
      } finally {
        if (borrowed !== undefined)
          sharedDistances =
            distances.length > borrowed.length ? distances : borrowed;
      }
    };
  }
  const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] = hull.faces;
  const tolerance: number = hull.tolerance;
  return (p: IAutoMovieVector3): IAutoMoviePhysicalHullNearest.IResult => {
    const borrowed: Float64Array | undefined = sharedDistances;
    sharedDistances = undefined;
    const distances: Float64Array =
      borrowed !== undefined && borrowed.length >= count
        ? borrowed
        : new Float64Array(count);
    try {
      const px: number = p.x;
      const py: number = p.y;
      const pz: number = p.z;
      let deepest: number = 0;
      let depth: number = -Infinity;
      for (let f: number = 0, pi: number = 0; f < count; ++f, pi += 4) {
        const d: number =
          planes[pi]! * px +
          planes[pi + 1]! * py +
          planes[pi + 2]! * pz -
          planes[pi + 3]!;
        distances[f] = d;
        if (d > depth) {
          depth = d;
          deepest = f;
        }
      }
      const outward: IAutoMovieVector3 = faces[deepest]!.normal;
      if (depth <= 0) {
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
      let least: number = Infinity;
      let leastDist: number = Infinity;
      let bx: number = 0;
      let by: number = 0;
      let bz: number = 0;
      for (let pass: number = -1; pass < count; ++pass) {
        const f: number = pass < 0 ? deepest : pass;
        if (pass === deepest) continue;
        const d: number = distances[f]!;
        if (d <= 0 || d >= leastDist) continue;
        let within: boolean = true;
        const end: number = starts[f + 1]!;
        for (
          let e: number = starts[f]!,
            o: number = physicalHullFlatEdgeStride * e;
          e < end;
          ++e, o += physicalHullFlatEdgeStride
        ) {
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
          const along: number = segmentShare(
            (px - fx) * ex + (py - fy) * ey + (pz - fz) * ez,
            edges[o + 6]!,
          );
          const cx: number = fx + ex * along;
          const cy: number = fy + ey * along;
          const cz: number = fz + ez * along;
          const dx: number = px - cx;
          const dy: number = py - cy;
          const dz: number = pz - cz;
          const gap: number = dx * dx + dy * dy + dz * dz;
          // Squaring differences above ~1e154 overflows `gap` to Infinity.
          if (gap < least) {
            least = gap;
            leastDist = Math.sqrt(gap);
            bx = cx;
            by = cy;
            bz = cz;
          } else if (gap === Infinity) {
            const dist: number = hypotBinary64(dx, dy, dz);
            if (dist < leastDist) {
              leastDist = dist;
              bx = cx;
              by = cy;
              bz = cz;
            }
          }
        }
        if (within) {
          const n: IAutoMovieVector3 = faces[f]!.normal;
          const offset: number = planes[4 * f + 3]!;
          const nx: number = n.x;
          const ny: number = n.y;
          const nz: number = n.z;
          const ax: number = Math.abs(nx);
          const ay: number = Math.abs(ny);
          const az: number = Math.abs(nz);
          // Reconstruct the dominant coordinate from the plane offset so extreme
          // offsets (e.g. px = 1e200, n = +X, offset = 1) avoid px - d * nx cancellation.
          let rx: number = px - d * nx;
          let ry: number = py - d * ny;
          let rz: number = pz - d * nz;
          let candX: number = rx;
          let candY: number = ry;
          let candZ: number = rz;
          if (ax >= ay && ax >= az && ax > 0) {
            candX = (offset - ny * ry - nz * rz) / nx;
          } else if (ay >= az && ay > 0) {
            candY = (offset - nx * rx - nz * rz) / ny;
          } else if (az > 0) {
            candZ = (offset - nx * rx - ny * ry) / nz;
          }
          if (
            Math.abs(candX) < Infinity &&
            Math.abs(candY) < Infinity &&
            Math.abs(candZ) < Infinity
          ) {
            const rawRes: number = Math.abs(nx * rx + ny * ry + nz * rz - offset);
            const candRes: number = Math.abs(
              nx * candX + ny * candY + nz * candZ - offset,
            );
            if (!(rawRes < candRes)) {
              rx = candX;
              ry = candY;
              rz = candZ;
            }
          }
          return {
            distance: d,
            point: { x: rx, y: ry, z: rz },
            normal: d > tolerance ? { x: nx, y: ny, z: nz } : outward,
          };
        }
      }
      const best: number = leastDist;
      return {
        distance: best,
        point: { x: bx, y: by, z: bz },
        normal:
          best > tolerance
            ? { x: (px - bx) / best, y: (py - by) / best, z: (pz - bz) / best }
            : outward,
      };
    } finally {
      if (borrowed !== undefined)
        sharedDistances =
          distances.length > borrowed.length ? distances : borrowed;
    }
  };
}
