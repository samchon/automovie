import type { IAutoMovieEnvironmentCollisionShape } from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";

/**
 * List what a body meets in an environment at a second: every solid, and the
 * grounds that are walkable and available by then.
 *
 * @param moved The solids of placements that no longer stand as declared, by
 *   placement id.
 */
export function environmentScene(
  { patches, collisions }: Pick<IEnvironmentState, "patches" | "collisions">, at: number,
  moved: ReadonlyMap<string, readonly IAutoMovieEnvironmentCollisionShape[]>,
): readonly IAutoMovieEnvironmentCollisionShape[] {
  const keyOf = (spaceId: string, surfaceId: string): string => JSON.stringify([
    spaceId,
    surfaceId,
  ]);
  const open: ReadonlySet<string> = new Set(patches
    .filter(({ walkable, support }) => walkable && (support.availableStart === null || support.availableStart <= at))
    .map(({ support }) => keyOf(support.spaceId, support.surfaceId)));
  return [
    ...collisions.filter(({ entryId, geometry }) => geometry.kind === "ground"
      ? open.has(keyOf(geometry.spaceId, geometry.surfaceId)) : !moved.has(entryId)),
    ...[...moved.values()].flat(),
  ];
}
