/*
 * Collect object equivalence without serializing the host's equality token.
 */
export function addGroup(
  groups: Map<string, Set<string>>,
  identity: string,
  position: string,
): void {
  let positions: Set<string> | undefined = groups.get(identity);
  if (positions === undefined) {
    positions = new Set();
    groups.set(identity, positions);
  }
  positions.add(position);
}
