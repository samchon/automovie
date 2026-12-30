import type { IKept } from "./IKept";

/**
 * Add the storage behind a retained answer once per charge. The store always
 * includes the root itself. With no other storage, no iterator is needed.
 */
export function includeKept(
  item: object,
  kept: IKept,
  owners: Map<object, number>,
  walked: Map<object, unknown>,
): void {
  if (kept.owners.size === 1) {
    owners.set(item, kept.owners.get(item)!);
    return;
  }
  // Private metadata cannot be an input node. Findings share the walk with
  // their value but have their own owners, so must take over the buffers too.
  if (walked.get(kept) === owners) return;
  walked.set(kept, owners);
  for (const [owner, size] of kept.owners) owners.set(owner, size);
}
