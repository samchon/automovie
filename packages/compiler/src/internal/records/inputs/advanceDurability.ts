import type { DeclarationKinds } from "./DeclarationKinds";
import type { IRoot } from "./IRoot";
import { durabilityOf } from "./durabilityOf";

/**
 * Advance the per-durability change stamps of a forest for the roots that were
 * added, replaced or removed at `stamp`.
 *
 * A root's effective durability is the highest durability among itself and all of
 * its nested child declarations, so an edit to a container holding an inline asset
 * invalidates asset-tier readers too.
 */
export function advanceDurability(
  previous: readonly [number, number, number],
  changed: Iterable<IRoot>,
  stamp: number,
  kinds: DeclarationKinds,
): readonly [number, number, number] {
  let highest: -1 | 0 | 1 | 2 = -1;
  for (const root of changed) {
    const own: 0 | 1 | 2 = durabilityOf(root.node.type, kinds);
    if (own > highest) highest = own;
    for (const child of root.children) {
      const nested: 0 | 1 | 2 = durabilityOf(child.type, kinds);
      if (nested > highest) highest = nested;
    }
    if (highest === 2) break;
  }
  if (highest < 0) return previous;
  return [
    highest >= 0 ? stamp : previous[0],
    highest >= 1 ? stamp : previous[1],
    highest >= 2 ? stamp : previous[2],
  ];
}
