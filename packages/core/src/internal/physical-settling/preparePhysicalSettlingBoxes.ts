import type { IPhysicalSettlingCollider } from "./IPhysicalSettlingCollider";
import type { IPhysicalSettlingContext } from "./IPhysicalSettlingContext";

/**
 * Prepare every collider but the floor's, in creation order, each with its
 * owning body and its place in the world's creation order.
 */
export function preparePhysicalSettlingBoxes(context: IPhysicalSettlingContext): {
  entries: readonly IPhysicalSettlingCollider[];
} {
  const entries: IPhysicalSettlingCollider[] = [];
  for (const [index, collider] of context.world.colliders.entries()) {
    if (context.bound.colliders[collider.handle]?.body === "floor") continue;
    entries.push({
      owner: context.bound.owners[collider.handle] ?? -1,
      collider,
      index,
    });
  }
  return { entries };
}
