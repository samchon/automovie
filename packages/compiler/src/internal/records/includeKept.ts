import type { IKept } from "./IKept";

/**
 * A reference to the root keeps its direct storage alive. Copying every
 * descendant here would make a chain of single-child answers quadratic.
 */
export function includeKept(
  item: object,
  kept: IKept,
  owners: Map<object, number>,
): void {
  owners.set(item, kept.owners.get(item)!);
}
