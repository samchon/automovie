import type { IAutoMovieVector3, IAutoMovieWorldBounds } from "@automovie/interface";

import { flatDoubledArea } from "../planar-area/flatDoubledArea";
import { planarCentroid } from "../planar-area/planarCentroid";
import { intersectConvexPolygons } from "../planar-intersection/intersectConvexPolygons";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import { cross, subtract } from "../vectors/vector3";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { collisionIndex } from "./collisionIndex";

type Point = [number, number];

interface IFacet {
  readonly bounds: IAutoMovieWorldBounds;
  readonly plan: readonly Point[];
  readonly origin: IAutoMovieVector3;
  readonly normal: IAutoMovieVector3;
}

/**
 * Integrate the intersection of closed oriented shells in vertical columns.
 * A shell's membership is the signed sum of its faces above the point. For
 * the second shell count faces below instead. Each pair then contributes
 * the positive part of the height difference, with opposite signs at exits.
 * Signed fans preserve holes and concave rings without filling their gaps.
 */
export function prepareRegionOverlap() {
  const cache = new Map<IEnvironmentRegionRecord, ReturnType<typeof project>>();
  function read(region: IEnvironmentRegionRecord) {
    let result = cache.get(region);
    if (!result) cache.set(region, result = project(region));
    return result;
  }
  return (first: IEnvironmentRegionRecord, second: IEnvironmentRegionRecord, compare: () => void): number | null => {
    if ((!first.enclosed && !first.boundaryFaces) || (!second.enclosed && !second.boundaryFaces)) return null;
    const a = read(first);
    const b = read(second);
    if (!a.facets.length || !b.facets.length) return null;
    let volume = 0;
    let correction = 0;
    for (const high of a.facets) {
      for (const low of b.nearby(high.bounds)) {
        if (high.bounds.max.y <= low.bounds.min.y) continue;
        compare();
        const common = intersectConvexPolygons(high.plan, low.plan);
        if (!common.success) return null;
        if (common.value.length < 3) continue;
        // A nearly vertical facet can rise past binary64, and two such rises cancel to NaN.
        let overflowed = false;
        const difference = ([x, z]: Point): number => {
          const above = (high.origin.y - low.origin.y) + rise(high, x, z);
          const below = rise(low, x, z);
          overflowed ||= Math.abs(above) === Infinity || Math.abs(below) === Infinity;
          return above - below;
        };
        const positive = clipPlanarPolygonEdge(common.value, difference, 0,
          (p, q, dp, dq): Point | undefined => {
            if (!dp || !dq) return undefined;
            const t = dp / (dp - dq);
            return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
          });
        if (overflowed) return null;
        if (positive.length < 3) continue;
        // The integral of an affine height is area times height at the centroid.
        // Clipping keeps the first triangle's signed winding in XZ.
        const [x, z, twiceArea] = planarCentroid(positive, 0, 1);
        // A shared segment can acquire apparent area from two independently
        // transformed sets of endpoints. Use the same bound as planar admission.
        if (Math.abs(twiceArea) <= flatDoubledArea(positive, 0, 1)) continue;
        const term = Math.sign(low.normal.y) * twiceArea * Math.max(0, difference([x, z])) / 2;
        const corrected = term - correction;
        const next = volume + corrected;
        // An overflowed sum cannot be corrected and has no volume to report.
        if (overflowed || Math.abs(next) === Infinity) return null;
        correction = (next - volume) - corrected;
        volume = next;
      }
    }
    return Math.max(0, volume);
  };
}

function rise({ normal, origin }: IFacet, x: number, z: number): number {
  return ((origin.x - x) * normal.x + (origin.z - z) * normal.z) / normal.y;
}

function project(region: IEnvironmentRegionRecord) {
  const facets: IFacet[] = [];
  for (const face of region.boundaryFaces ?? region.faces) {
    if (!face.normal.y) continue;
    for (const ring of [face.outline, ...face.holes]) {
      for (let i = 2; i < ring.length; ++i) {
        const a = ring[0]!, b = ring[i - 1]!, c = ring[i]!;
        const normal = cross(subtract(b, a), subtract(c, a));
        if (!normal.y) continue;
        facets.push({
          normal, origin: a, plan: [[a.x, a.z], [b.x, b.z], [c.x, c.z]],
          bounds: {
            min: { x: Math.min(a.x, b.x, c.x), y: Math.min(a.y, b.y, c.y), z: Math.min(a.z, b.z, c.z) },
            max: { x: Math.max(a.x, b.x, c.x), y: Math.max(a.y, b.y, c.y), z: Math.max(a.z, b.z, c.z) },
          },
        });
      }
    }
  }
  // Every lower face below the upper face may contribute, even with disjoint Y ranges.
  const index = facets.length ? collisionIndex(facets) : null;
  return {
    facets,
    nearby: ({ min, max }: IAutoMovieWorldBounds) =>
      index?.({ min: { ...min, y: -Number.MAX_VALUE }, max }) ?? [],
  };
}
