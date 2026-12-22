/** Every known entity that a declaration names anywhere. */
export function namedEntities(value: unknown, known: ReadonlySet<string>, found: Set<string> = new Set()): Set<string> {
  if (typeof value === "string") {
    if (known.has(value)) found.add(value);
  } else if (typeof value === "object" && value !== null)
    for (const held of Object.values(value)) namedEntities(held, known, found);
  return found;
}
