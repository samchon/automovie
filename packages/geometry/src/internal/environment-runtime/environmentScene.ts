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
  const openBySpace = new Map<string, Set<string>>();
  const markOpen = (spaceId: string, surfaceId: string): void => {
    let set = openBySpace.get(spaceId);
    if (!set) openBySpace.set(spaceId, (set = new Set()));
    set.add(surfaceId);
  };
  for (let i: number = 0; i < patches.length; ++i) {
    const { walkable, support } = patches[i]!;
    if (walkable && (support.availableStart === null || support.availableStart <= at)) {
      markOpen(support.spaceId, support.surfaceId);
    }
  }
  // Not every ground of a model lies in its place at rest.
  for (let i: number = 0; i < grounds.length; ++i) {
    const { walkable, entryId, spaceId, surface } = grounds[i]!;
    if (walkable && (surface.availableStart ?? -Infinity) <= at) {
      markOpen(spaceId, entryId + "/" + surface.id);
    }
  }
  const hasMoved: boolean = moved.size > 0;
  const out: IAutoMovieEnvironmentCollisionShape[] = [];
  for (let i: number = 0; i < collisions.length; ++i) {
    const shape = collisions[i]!;
    if (hasMoved && moved.has(shape.entryId)) continue;
    if (shape.geometry.kind === "ground") {
      if (!openBySpace.get(shape.geometry.spaceId)?.has(shape.geometry.surfaceId)) continue;
    }
    out.push(shape);
  }
  if (hasMoved) {
    for (const shapes of moved.values()) {
      for (let i: number = 0; i < shapes.length; ++i) {
        const shape = shapes[i]!;
        if (shape.geometry.kind === "ground") {
          if (!openBySpace.get(shape.geometry.spaceId)?.has(shape.geometry.surfaceId)) continue;
        }
        out.push(shape);
      }
    }
  }
  return out;
}
