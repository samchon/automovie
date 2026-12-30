import type { IAutoMovieEnvironment, IAutoMovieWorldBounds } from "@automovie/interface";

import { collisionIndex } from "./collisionIndex";
import type { environmentElementResults } from "./environmentElementResults";

/**
 * Share the placement index across reads of one layout. Defer the placement
 * scan until the first probe and the spatial tree until a bounded target exists.
 */
export function prepareOverlapIndex(
  placements: readonly IAutoMovieEnvironment.IPlacement[],
): (counts: environmentElementResults.IWorkCounts, placementId: string) => readonly string[] {
  type IBounded = IAutoMovieEnvironment.IPlacement & { readonly bounds: IAutoMovieWorldBounds };
  function hasBounds(row: IAutoMovieEnvironment.IPlacement): row is IBounded {
    return row.bounds !== null;
  }

  let bounded: IBounded[] | undefined;
  let byId: Map<string, IBounded> | undefined;
  let spatial: ReturnType<typeof collisionIndex<IBounded>> | undefined;
  return (counts, placementId) => {
    if (!byId || !bounded) {
      bounded = [];
      byId = new Map();
      for (const row of placements) {
        if (!hasBounds(row)) continue;
        bounded.push(row);
        byId.set(row.id, row);
      }
    }
    const target: IBounded | undefined = byId.get(placementId);
    if (!target) return [];
    spatial ??= collisionIndex(bounded);
    const nearby: readonly IBounded[] = spatial(target.bounds);
    counts.overlapCandidatesChecked += nearby.length;
    const ids: string[] = [];
    for (const other of nearby) if (other.id !== placementId) ids.push(other.id);
    return ids;
  };
}
