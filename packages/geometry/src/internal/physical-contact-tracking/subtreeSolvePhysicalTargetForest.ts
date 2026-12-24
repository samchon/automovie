/**
 * A bone and every bone below it, depth first.
 */
export function subtreeSolvePhysicalTargetForest(
  children: ReadonlyMap<string, readonly string[]>,
  bone: string,
): string[] | null {
  const pending: string[] = [bone];
  const seen: Set<string> = new Set();
  const ordered: string[] = [];
  while (pending.length > 0) {
    const parent = pending.pop()!;
    if (seen.has(parent)) return null;
    seen.add(parent);
    ordered.push(parent);
    const row = children.get(parent);
    if (row)
      for (let index = row.length -
      1; index >= 0; --index)
      pending.push(row[index]!);
  }
  return ordered;
}
