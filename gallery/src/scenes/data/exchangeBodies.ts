/**
 * Pair the bodies of a catalogue so that people who differ much are exchanged.
 *
 * Two bodies lie apart by the sum of the squared differences of their measures,
 * each divided by its variance in the catalogue (the standardized Euclidean
 * distance, squared). The pairs are a greedy matching: the two that lie farthest
 * apart are exchanged for each other, then the two farthest of the others, so
 * that people who differ still differ after the exchange. One body left over at
 * an odd count takes the one that lies farthest from it. The sum over all pairs
 * is at least half of the greatest one and need not reach it.
 *
 * @reference Avis, A survey of heuristics for the weighted matching problem,
 *   Networks 13 (1983), https://doi.org/10.1002/net.3230130404
 * @param bodies The measures of each body by its id, in one order of measures.
 * @returns The body that each one is exchanged for; none for a body alone.
 */
export function exchangeBodies(
  bodies: ReadonlyMap<string, readonly number[]>,
): ReadonlyMap<string, string> {
  const ids: string[] = [...bodies.keys()];
  const count: number = Math.max(0, ...[...bodies.values()].map((measures) => measures.length));
  const variances: number[] = Array.from({ length: count }, (_, k): number => {
    const values: number[] = ids.map((id) => bodies.get(id)![k]!);
    const mean: number = values.reduce((sum, value) => sum + value, 0) / values.length;
    return values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  });
  /** A measure that all bodies share tells none apart. */
  function apart(a: string, b: string): number {
    return variances.reduce(
      (sum, variance, k) =>
        variance === 0 ? sum : sum + (bodies.get(a)![k]! - bodies.get(b)![k]!) ** 2 / variance,
      0,
    );
  }
  const pairs: [string, string][] = ids
    .flatMap((a, i) => ids.slice(i + 1).map((b): [string, string] => [a, b]))
    .sort((one, other) => apart(...other) - apart(...one));
  const exchanged: Map<string, string> = new Map();
  for (const [a, b] of pairs)
    if (!exchanged.has(a) && !exchanged.has(b)) exchanged.set(a, b).set(b, a);
  for (const id of ids) {
    const farthest: [string, string] | undefined = pairs.find((pair) => pair.includes(id));
    if (!exchanged.has(id) && farthest !== undefined)
      exchanged.set(id, farthest[0] === id ? farthest[1] : farthest[0]);
  }
  return exchanged;
}
