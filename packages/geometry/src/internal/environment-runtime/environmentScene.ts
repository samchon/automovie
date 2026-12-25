import type { IAutoMovieEnvironmentCollisionShape } from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";

/**
 * List what a body meets in an environment at a second: every solid, and the
 * grounds that are walkable and available by then.
 *
 * @param moved The solids and the grounds of placements that no longer stand as
 *   declared, by placement id.
 */
export function environmentScene(
  { patches, grounds, collisions }: Pick<IEnvironmentState, "patches" | "grounds" | "collisions">, at: number,
  moved: ReadonlyMap<string, readonly IAutoMovieEnvironmentCollisionShape[]>,
): readonly IAutoMovieEnvironmentCollisionShape[] {
  const keyOf = (spaceId: string, surfaceId: string): string => JSON.stringify([
    spaceId,
    surfaceId,
  ]);
  const open: ReadonlySet<string> = new Set([
    ...patches
      .filter(({ walkable, support }) => walkable && (support.availableStart === null || support.availableStart <= at))
      .map(({ support }) => keyOf(support.spaceId, support.surfaceId)),
    // Not every ground of a model lies in its place at rest.
    ...grounds
      .filter(({ walkable, surface: { availableStart } }) => walkable && (availableStart ?? -Infinity) <= at)
      .map(({ entryId, spaceId, surface }) => keyOf(spaceId, entryId + "/" + surface.id)),
  ]);
  return [...collisions.filter(({ entryId }) => !moved.has(entryId)), ...[...moved.values()].flat()]
    .filter(({ geometry }) => geometry.kind !== "ground" || open.has(keyOf(geometry.spaceId, geometry.surfaceId)));
}
