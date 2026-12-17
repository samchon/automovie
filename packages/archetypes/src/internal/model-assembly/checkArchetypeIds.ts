import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

/**
 * Check the two independent namespaces of a newly admitted rest model.
 *
 * @param archetype Producer label for diagnostics.
 * @param parts Visible parts in declaration order.
 * @param contacts Contact declarations in producer order.
 * @throws {Error} For a repeated ID within either namespace.
 */
export function checkArchetypeIds(
  archetype: string,
  parts: readonly IAutoMovieModelPart[],
  contacts: readonly IAutoMovieAffordance[],
): void {
  const ids: Set<string> = new Set();
  for (const part of parts) {
    if (ids.has(part.id))
      throw new Error(`Archetype ${archetype} already has a part "${part.id}"`);
    ids.add(part.id);
  }
  ids.clear();
  for (const contact of contacts) {
    if (ids.has(contact.id))
      throw new Error(`Archetype ${archetype} already has an affordance "${contact.id}"`);
    ids.add(contact.id);
  }
}
