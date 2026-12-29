import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { prepareRegionContains } from "./prepareRegionContains";
import { prepareRegionParents } from "./prepareRegionParents";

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
  parents?: ReturnType<typeof prepareRegionParents>,
  contains?: (region: IEnvironmentRegionRecord, point: IAutoMovieVector3) => boolean,
): IEnvironmentRegionRecord | null {
  const hits: IEnvironmentRegionRecord[] = [];
  for (const region of regions) {
    if (!inBounds(region.bounds, point)) continue;
    if (contains ? contains(region, point) : prepareRegionContains(region)(point)) hits.push(region);
  }
  if (hits.length === 0) return null;
  if (hits.length === 1) return hits[0]!;

  const { isAncestor } = parents ?? prepareRegionParents(regions);
  // Eliminate any hit that is an ancestor of another hit.
  const innermost: IEnvironmentRegionRecord[] = hits.filter(
    (candidate) => !hits.some((other) => other !== candidate && isAncestor(candidate, other)),
  );
  // Break any remaining undeclared overlap ties by earliest declaration order.
  innermost.sort((a, b) => a.declarationIndex - b.declarationIndex);
  return innermost[0] ?? null;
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
