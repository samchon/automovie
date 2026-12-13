import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../../vectors/vector3/cross";
import { normalize } from "../../vectors/vector3/normalize";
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
    const seed: IAutoMovieVector3 =
      Math.abs(normal.x) <= Math.abs(normal.y) &&
      Math.abs(normal.x) <= Math.abs(normal.z)
        ? { x: 1, y: 0, z: 0 }
        : Math.abs(normal.y) <= Math.abs(normal.z)
          ? { x: 0, y: 1, z: 0 }
          : { x: 0, y: 0, z: 1 };
    const u: IAutoMovieVector3 = normalize(cross(normal, seed));
    const v: IAutoMovieVector3 = cross(normal, u);
    const ux: number = u.x;
    const uy: number = u.y;
    const uz: number = u.z;
    const vx: number = v.x;
    const vy: number = v.y;
    const vz: number = v.z;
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
    const hull: IPlanarPoint[] = walk(flat);
    const out: number[] = new Array<number>(hull.length);
    for (let i: number = 0; i < hull.length; ++i) out[i] = hull[i]!.index;
    return out;
  };
}
