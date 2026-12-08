/**
 * Admit a local anchor path segment against all earlier names at its level.
 */
export function admitBuildingId(
  id: string,
  names: Set<string>,
  path: string,
): void {
  if (id.trim().length === 0 || id.includes("/") || id === "." || id === "..")
    throw new Error(`${path} has invalid path segment "${id}"`);
  if (names.has(id)) throw new Error(`${path} repeats name "${id}"`);
  names.add(id);
}
