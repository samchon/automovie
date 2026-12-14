/**
 * Draw each kind of an archetype once per seed, however many dimensions and cases of a suite read it.
 *
 * A seed sweep measures several dimensions of the same kind at the same seed. Every measure reads the one immutable draw, so the sweep keeps every seed and every measured dimension while the producer builds each kind and seed once.
 *
 * @param draw The producer's draw of one kind at one seed.
 * @returns The same draw, built on the first read of a kind and seed and returned unchanged on every later read.
 */
export function archetypeDrawOnce<Kind extends string, Value>(
  draw: (kind: Kind, seed: number) => Value,
): (kind: Kind, seed: number) => Value {
  const drawn: Map<Kind, Value[]> = new Map();
  return (kind: Kind, seed: number): Value => {
    let seeds: Value[] | undefined = drawn.get(kind);
    if (seeds === undefined) drawn.set(kind, (seeds = []));
    if (!(seed in seeds)) seeds[seed] = draw(kind, seed);
    return seeds[seed]!;
  };
}
