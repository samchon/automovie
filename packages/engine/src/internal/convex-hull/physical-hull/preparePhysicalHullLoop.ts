import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { prepareSortedPlanarHull } from "../prepareSortedPlanarHull";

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
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(normal, seed),
    );
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.cross(normal, u);
    const flat: IPlanarPoint[] = [];
    points.forEach((p: IAutoMovieVector3, index: number): void => {
      if (member[index]!)
        flat.push({
          index,
          x: AutoMovieEngineVector3.dot(p, u),
          y: AutoMovieEngineVector3.dot(p, v),
        });
    });
    flat.sort(comparePlanarPoints);
    return walk(flat).map((p: IPlanarPoint): number => p.index);
  };
}

/** A projected vertex with its source index and face-plane coordinates. */
interface IPlanarPoint {
  /** Index into the source points, unchanged by projection or sorting. */
  index: number;

  /** Dot product on the first in-plane unit axis. */
  x: number;

  /** Dot product on the second in-plane unit axis. */
  y: number;
}

/** Order planar points by X, then Y. */
function comparePlanarPoints(a: IPlanarPoint, b: IPlanarPoint): number {
  return a.x - b.x || a.y - b.y;
}
