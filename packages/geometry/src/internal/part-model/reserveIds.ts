/**
 * Start a table of the names that an assembly has taken. Each occupied name records the first
 * suffix not yet tried for that name, which {@link allocateId} carries on.
 */
export function reserveIds(names: Iterable<string>): Map<string, number> {
  const used: Map<string, number> = new Map();
  for (const name of names) used.set(name, 1);
  return used;
}
