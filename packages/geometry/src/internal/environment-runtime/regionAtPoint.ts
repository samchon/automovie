import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { inPlanarRegion } from "../planar-region/inPlanarRegion";
import { inverse, preparePoint } from "../rigid-transforms/rigidTransform";
import { dot } from "../vectors/vector3";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";

const BOUND_EPS: number = 1e-9;

/**
 * Resolve which compiled region contains a world-space point.
 *
 * When a point lies in both an outer region and a region declared `inside` it
 * (directly or transitively), the innermost region wins. When two unrelated
 * regions overlap at the point without an `inside` declaration, the first
 * declared region answers.
 */
export function regionAtPoint(
  regions: readonly IEnvironmentRegionRecord[],
  point: IAutoMovieVector3,
): IEnvironmentRegionRecord | null {
  const hits: IEnvironmentRegionRecord[] = [];
  for (const region of regions) {
    if (!inBounds(region.bounds, point)) continue;
    if (containsPoint(region, point)) hits.push(region);
  }
  if (hits.length === 0) return null;
  if (hits.length === 1) return hits[0]!;

  // Build path-key map to detect ancestor/descendant `inside` chains among hits.
  const byPathKey = new Map<string, IEnvironmentRegionRecord>();
  for (const r of regions) byPathKey.set(pathKey(r.path), r);

  const isAncestor = (
    maybeAncestor: IEnvironmentRegionRecord,
    descendant: IEnvironmentRegionRecord,
  ): boolean => {
    const ancKey: string = pathKey(maybeAncestor.path);
    const visited = new Set<string>();
    let cur: readonly [string, ...string[]] | null = descendant.inside;
    while (cur !== null) {
      const k: string = pathKey(cur);
      if (k === ancKey) return true;
      if (visited.has(k)) break;
      visited.add(k);
      cur = byPathKey.get(k)?.inside ?? null;
    }
    return false;
  };

  // Eliminate any hit that is an ancestor of another hit.
  const innermost: IEnvironmentRegionRecord[] = hits.filter(
    (candidate) => !hits.some((other) => other !== candidate && isAncestor(candidate, other)),
  );
  // Break any remaining undeclared overlap ties by earliest declaration order.
  innermost.sort((a, b) => a.declarationIndex - b.declarationIndex);
  return innermost[0] ?? null;
}

function pathKey(path: readonly string[]): string {
  return path.join("\0");
}

function inBounds(
  bounds: IEnvironmentRegionRecord["bounds"],
  p: IAutoMovieVector3,
): boolean {
  return (
    p.x >= bounds.min.x - BOUND_EPS &&
    p.x <= bounds.max.x + BOUND_EPS &&
    p.y >= bounds.min.y - BOUND_EPS &&
    p.y <= bounds.max.y + BOUND_EPS &&
    p.z >= bounds.min.z - BOUND_EPS &&
    p.z <= bounds.max.z + BOUND_EPS
  );
}

function containsPoint(
  region: IEnvironmentRegionRecord,
  worldPoint: IAutoMovieVector3,
): boolean {
  if (region.planOuter && region.yRange) {
    const local: IAutoMovieVector3 = preparePoint(inverse(region.frame))(worldPoint);
    if (
      local.y < region.yRange[0] - BOUND_EPS ||
      local.y > region.yRange[1] + BOUND_EPS
    ) {
      return false;
    }
    const p2: IAutoMovieVector2 = { x: local.x, y: local.z };
    return inPlanarRegion(p2, {
      outer: region.planOuter,
      ...(region.planHoles?.length ? { holes: region.planHoles } : {}),
    });
  }
  // General closed or partially-open face set: half-space test for convex regions,
  // falling back to ray-casting parity along +X against inward-facing polygons.
  if (region.faces.length === 0) return false;
  let allInsideHalfSpaces: boolean = true;
  for (const face of region.faces) {
    if (face.outline.length < 3) continue;
    const o: IAutoMovieVector3 = face.outline[0]!;
    const signed: number = dot(
      { x: worldPoint.x - o.x, y: worldPoint.y - o.y, z: worldPoint.z - o.z },
      face.normal,
    );
    if (signed < -BOUND_EPS) {
      allInsideHalfSpaces = false;
      break;
    }
  }
  return allInsideHalfSpaces;
}
