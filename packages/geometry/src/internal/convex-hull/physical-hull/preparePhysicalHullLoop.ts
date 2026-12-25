import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { prepareSortedPlanarHull } from "../prepareSortedPlanarHull";
import type { IPhysicalHullPlanarPoint as IPlanarPoint } from "./IPhysicalHullPlanarPoint";
import { comparePhysicalHullPlanarPoints } from "./comparePhysicalHullPlanarPoints";

/**
 * Prepare a reader of a face's boundary indices.
 *
 * The boundary runs counter-clockwise about the normal. Members are projected
 * onto two in-plane axes and walked by Andrew's monotone chain; collinear
 * members are left out. It starts at the member lowest on the first axis.
 */
export function preparePhysicalHullLoop(
  points: readonly IAutoMovieVector3[],
): (
  member: readonly boolean[],
  normal: IAutoMovieVector3,
  indices?: readonly number[],
) => number[] {
  const walk: (sorted: readonly IPlanarPoint[]) => IPlanarPoint[] =
    prepareSortedPlanarHull("x", "y");
  return (member, normal, indices): number[] => {
    const nx: number = normal.x;
    const ny: number = normal.y;
    const nz: number = normal.z;
    const anx: number = Math.abs(nx);
    const any: number = Math.abs(ny);
    const anz: number = Math.abs(nz);
    let ux: number;
    let uy: number;
    let uz: number;
    if (anx <= any && anx <= anz) {
      // normal x (1, 0, 0) = (0, nz, -ny)
      ux = 0;
      uy = nz;
      uz = -ny;
    } else if (any <= anz) {
      // normal x (0, 1, 0) = (-nz, 0, nx)
      ux = -nz;
      uy = 0;
      uz = nx;
    } else {
      // normal x (0, 0, 1) = (ny, -nx, 0)
      ux = ny;
      uy = -nx;
      uz = 0;
    }
    const uLen: number = hypotBinary64(ux, uy, uz);
    if (uLen > 0) {
      const inv: number = 1 / uLen;
      ux *= inv;
      uy *= inv;
      uz *= inv;
    } else {
      ux = 0;
      uy = 0;
      uz = 0;
    }
    const vx: number = ny * uz - nz * uy;
    const vy: number = nz * ux - nx * uz;
    const vz: number = nx * uy - ny * ux;

    // Fast path for non-collinear 3-vertex faces: match Andrew's monotone
    // chain starting at the minimum (u, v) vertex in O(1) with zero scratch.
    if (indices !== undefined && indices.length === 3) {
      let i0: number = indices[0]!;
      let i1: number = indices[1]!;
      let i2: number = indices[2]!;
      const p0: IAutoMovieVector3 = points[i0]!;
      const p1: IAutoMovieVector3 = points[i1]!;
      const p2: IAutoMovieVector3 = points[i2]!;
      let x0: number = p0.x * ux + p0.y * uy + p0.z * uz;
      let y0: number = p0.x * vx + p0.y * vy + p0.z * vz;
      let x1: number = p1.x * ux + p1.y * uy + p1.z * uz;
      let y1: number = p1.x * vx + p1.y * vy + p1.z * vz;
      let x2: number = p2.x * ux + p2.y * uy + p2.z * uz;
      let y2: number = p2.x * vx + p2.y * vy + p2.z * vz;
      if (x1 < x0 || (x1 === x0 && y1 < y0)) {
        const ti: number = i0;
        const tx: number = x0;
        const ty: number = y0;
        i0 = i1;
        x0 = x1;
        y0 = y1;
        i1 = ti;
        x1 = tx;
        y1 = ty;
      }
      if (x2 < x0 || (x2 === x0 && y2 < y0)) {
        const ti: number = i0;
        const tx: number = x0;
        const ty: number = y0;
        i0 = i2;
        x0 = x2;
        y0 = y2;
        i2 = ti;
        x2 = tx;
        y2 = ty;
      }
      const cross2d: number = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
      if (cross2d > 0) return [i0, i1, i2];
      if (cross2d < 0) return [i0, i2, i1];
    }

    const flat: IPlanarPoint[] = [];
    if (indices !== undefined) {
      for (let i: number = 0; i < indices.length; ++i) {
        const index: number = indices[i]!;
        const p: IAutoMovieVector3 = points[index]!;
        flat.push({
          index,
          x: p.x * ux + p.y * uy + p.z * uz,
          y: p.x * vx + p.y * vy + p.z * vz,
        });
      }
    } else {
      for (let index: number = 0; index < points.length; ++index) {
        if (member[index]!) {
          const p: IAutoMovieVector3 = points[index]!;
          flat.push({
            index,
            x: p.x * ux + p.y * uy + p.z * uz,
            y: p.x * vx + p.y * vy + p.z * vz,
          });
        }
      }
    }
    flat.sort(comparePhysicalHullPlanarPoints);
    // Keep the canonical smallest input index for coincident projected corners
    // so Andrew's lower and upper chains never select different duplicate copies.
    let unique: number = 0;
    for (let i: number = 0; i < flat.length; ++i) {
      const cur: IPlanarPoint = flat[i]!;
      if (
        unique > 0 &&
        flat[unique - 1]!.x === cur.x &&
        flat[unique - 1]!.y === cur.y
      )
        continue;
      flat[unique++] = cur;
    }
    flat.length = unique;
    const hull: IPlanarPoint[] = walk(flat);
    const out: number[] = new Array<number>(hull.length);
    for (let i: number = 0; i < hull.length; ++i) out[i] = hull[i]!.index;
    return out;
  };
}
