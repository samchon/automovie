import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import { IAutoMovieTransform } from "@automovie/interface";

import { readLocal } from "./readLocal";
import { readWorld } from "./readWorld";

const compose = AutoMovieGeometryMatrix4.compose;
const multiply = AutoMovieGeometryMatrix4.multiply;

/**
 * Rebuild descendants after an ancestor's world matrix changes.
 *
 * Use admitted local transforms and acyclic child lists. The supplied world
 * map is updated in place, and the ancestor entry is retained. A missing
 * descendant transform can throw after other descendants were updated.
 */
export function recompose(
  id: string,
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
  childrenById: Map<string, string[]>,
): void {
  const parentWorld: number[] = readWorld(world, id, "recompose parent");
  for (const child of childrenById.get(id) ?? []) {
    const t: IAutoMovieTransform = readLocal(localById, child);
    const local: number[] = compose(t.translation, t.rotation, t.scale);
    world.set(child, multiply(parentWorld, local));
    recompose(child, world, localById, childrenById);
  }
}
