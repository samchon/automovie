import type { IHumanGroupContactLink } from "./IHumanGroupContactLink";

/**
 * Index declared links by unordered cast slots and retain declaration order.
 *
 * The pair key is canonicalized before lookup, lower slot first, as in
 * bullet3 d3afe76, src/BulletCollision/BroadphaseCollision/btOverlappingPairCache.cpp,
 * `btHashedOverlappingPairCache::findPair`. Only the pair indexing is borrowed:
 * each pair keeps its links in authored order for the phase sweep.
 */
export function indexGroupContactPairs<Link extends IHumanGroupContactLink>(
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
