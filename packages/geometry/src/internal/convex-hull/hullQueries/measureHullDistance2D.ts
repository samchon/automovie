import type { IAutoMovieVector3 } from "@automovie/interface";

import { segmentsMeet } from "../../planar-outline/segmentsMeet";
import { segmentSegmentDistance } from "../../segment-geometry/segmentDistanceOperations/segmentSegmentDistance";
import { preparePointInHull } from "./preparePointInHull";

/**
 * The least distance between two convex hulls on the XZ plane, zero where they
 * meet.
 *
 * `y` is ignored. A hull of one or two vertices is its point or segment, and an
 * empty hull gives `Infinity`.
 *
 * Containment is tested first, at one vertex of each hull, and then every edge
 * against every edge: `computeContainmentDistance` and `computeFacetDistance`
 * of JTS's `DistanceOp`,
 * `modules/core/src/main/java/org/locationtech/jts/operation/distance/DistanceOp.java`
 * at commit 2bedbab61d007fbeb0d61696fdc8cf50bf05edeb (EPL-2.0 or EDL-1.0,
 * Copyright (c) 2016 Vivid Solutions; the method only).
 *
 * @reference [JTS](https://github.com/locationtech/jts): how containment and facets
 * give a distance, its principle alone
 */
export function measureHullDistance2D(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
): number {
  const first: IAutoMovieVector3[] = a.map(flat);
  const second: IAutoMovieVector3[] = b.map(flat);
  if (first.length === 0 || second.length === 0) return Infinity;
  if (
    preparePointInHull(second)(first[0]!) ||
    preparePointInHull(first)(second[0]!)
  )
    return 0;
  let least: number = Infinity;
  for (let i: number = 0; i < edges(first); ++i) {
    const a0: IAutoMovieVector3 = first[i]!;
    const a1: IAutoMovieVector3 = first[(i + 1) % first.length]!;
    for (let j: number = 0; j < edges(second); ++j) {
      const b0: IAutoMovieVector3 = second[j]!;
      const b1: IAutoMovieVector3 = second[(j + 1) % second.length]!;
      if (
        segmentsMeet(
          { x: a0.x, y: a0.z },
          { x: a1.x, y: a1.z },
          { x: b0.x, y: b0.z },
          { x: b1.x, y: b1.z },
        ) !== null
      )
        return 0;
      const gap: number = segmentSegmentDistance(a0, a1, b0, b1);
      if (gap === 0) return 0;
      if (gap < least) least = gap;
    }
  }
  return least;
}

function flat({ x, z }: IAutoMovieVector3): IAutoMovieVector3 {
  return { x, y: 0, z };
}

/** A segment has one edge, and a point stands as one collapsed edge. */
function edges(hull: readonly IAutoMovieVector3[]): number {
  return hull.length < 3 ? 1 : hull.length;
}
