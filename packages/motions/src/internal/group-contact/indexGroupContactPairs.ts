/** Index declared links by unordered cast slots and retain declaration order. */
export function indexGroupContactPairs<Link extends IGroupContactLink>(
  subjects: readonly string[],
  edges: readonly Link[],
): readonly ReadonlyMap<number, readonly Link[]>[] {
  const ordinals: Map<string, number> = new Map(
    subjects.map((subject, index) => [subject, index]),
  );
  const pairs: Map<number, Link[]>[] = subjects.map(() => new Map());
  for (const edge of edges) {
    const i: number = ordinals.get(edge.a.subject)!;
    const j: number = ordinals.get(edge.b.subject)!;
    const row: Map<number, Link[]> = pairs[Math.min(i, j)]!;
    const column: number = Math.max(i, j);
    const pair: Link[] = row.get(column) ?? [];
    if (pair.length === 0) row.set(column, pair);
    pair.push(edge);
  }
  return pairs;
}

interface IGroupContactLink {
  a: { subject: string };
  b: { subject: string };
}
