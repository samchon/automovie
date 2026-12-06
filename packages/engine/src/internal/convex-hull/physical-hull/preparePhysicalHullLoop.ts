import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";
import { normalize } from "../../vectors/vector3/normalize";
import { prepareSortedPlanarHull } from "../prepareSortedPlanarHull";
import { comparePhysicalHullPlanarPoints } from "./comparePhysicalHullPlanarPoints";
import type { IPhysicalHullPlanarPoint as IPlanarPoint } from "./IPhysicalHullPlanarPoint";

/**
 * Prepare a reader of a face's boundary indices.
 *
 * The boundary runs counter-clockwise about the normal. Members are projected
 * onto two in-plane axes and walked by Andrew's monotone chain; collinear
 * members are left out. It starts at the member lowest on the first axis.
 */
export function preparePhysicalHullLoop(
  points: readonly IAutoMovieVector3[],
): (member: readonly boolean[], normal: IAutoMovieVector3) => number[] {
  const walk: (sorted: readonly IPlanarPoint[]) => IPlanarPoint[] =
    prepareSortedPlanarHull("x", "y");
  return (member, normal): number[] => {
    const seed: IAutoMovieVector3 =
      Math.abs(normal.x) <= Math.abs(normal.y) &&
      Math.abs(normal.x) <= Math.abs(normal.z)
        ? { x: 1, y: 0, z: 0 }
        : Math.abs(normal.y) <= Math.abs(normal.z)
          ? { x: 0, y: 1, z: 0 }
          : { x: 0, y: 0, z: 1 };
    const u: IAutoMovieVector3 = normalize(
      cross(normal, seed),
    );
    const v: IAutoMovieVector3 = cross(normal, u);
    const flat: IPlanarPoint[] = [];
    points.forEach((p: IAutoMovieVector3, index: number): void => {
      if (member[index]!)
        flat.push({
          index,
          x: dot(p, u),
          y: dot(p, v),
        });
    });
    flat.sort(comparePhysicalHullPlanarPoints);
    return walk(flat).map((p: IPlanarPoint): number => p.index);
  };
}
