import type { IAutoMovieEnvironment } from "@automovie/interface";

import type { ISceneReader } from "./ISceneReader";

/**
 * Index a sample's moved placements once by literal occurrence path and
 * iterations, preserving the first matching moved body per key (#9046).
 */
export function indexMovedPlacements(
  moved: readonly ISceneReader.IMoved[],
): ReadonlyMap<string, ISceneReader.IMoved> {
  const byKey: Map<string, ISceneReader.IMoved> = new Map();
  for (const item of moved) {
    const key: string = indexMovedPlacements.key(item.placement);
    if (!byKey.has(key)) byKey.set(key, item);
  }
  return byKey;
}

export namespace indexMovedPlacements {
  /**
   * Canonical lookup key for a placement's literal path segments and repeat
   * iteration indices so embedded slashes in one segment never collide with
   * multi-segment paths (#9046).
   */
  export function key(
    placement: Pick<IAutoMovieEnvironment.IPlacement, "path" | "iterations">,
  ): string {
    return JSON.stringify([placement.path, placement.iterations]);
  }
}
