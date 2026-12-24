/**
 * Pair the bodies of a catalogue so that the people of a scene change most.
 *
 * Two bodies lie apart by the sum of the squared differences of their measures,
 * each divided by its variance in the catalogue (the standardized Euclidean
 * distance, squared). Each body is exchanged for the other one of its pair, and
 * at an odd count one body takes another without being taken for it. Of all such
 * exchanges this is one with the greatest sum of the distances between each body
 * and the one it takes.
 *
 * This is the maximum weight matching of Edmonds. A catalogue holds few bodies,
 * so the best exchange of each subset is found once, as Held and Karp find the
 * best tour of each subset. That takes at most `2^n` subsets of `n` bodies.
 *
 * @reference Edmonds, Maximum matching and a polyhedron with 0,1-vertices,
 *   J. Res. Natl. Bur. Stand. 69B (1965), https://doi.org/10.6028/jres.069B.013
 * @reference Held and Karp, A dynamic programming approach to sequencing problems,
 *   J. SIAM 10 (1962), https://doi.org/10.1137/0110015
 * @param bodies The measures of each body by its id, in one order of measures.
 * @returns The body that each one is exchanged for; none for a body alone.
 */
export function exchangeBodies(
  bodies: ReadonlyMap<string, readonly number[]>,
): ReadonlyMap<string, string> {
  const ids: string[] = [...bodies.keys()];
  if (ids.length < 2) return new Map();
  const measures: (readonly number[])[] = [...bodies.values()];
  const variances: number[] = measures[0]!.map((_, k): number => {
    const mean: number = measures.reduce((sum, values) => sum + values[k]!, 0) / ids.length;
    return measures.reduce((sum, values) => sum + (values[k]! - mean) ** 2, 0) / ids.length;
  });
  /** A measure that all bodies share tells none apart. */
  const apart: number[][] = measures.map((one) => measures.map((other) =>
    variances.reduce(
      (sum, variance, k) => variance === 0 ? sum : sum + (one[k]! - other[k]!) ** 2 / variance,
      0,
    )));
  const known: Map<string, IExchange> = new Map();
  /** The best exchange among the bodies left, by their places in the catalogue. */
  function best(left: readonly number[]): IExchange {
    if (left.length === 0) return NOTHING;
    const key: string = left.join();
    const found: IExchange | undefined = known.get(key);
    if (found !== undefined) return found;
    const [first, ...others] = left as [number, ...number[]];
    const choices: IExchange[] = others.map((other: number): IExchange => {
      const rest: IExchange = best(others.filter((one) => one !== other));
      return {
        sum: 2 * apart[first]![other]! + rest.sum,
        takes: [[first, other], [other, first], ...rest.takes],
      };
    });
    if (left.length % 2 === 1) {
      const taken: number = farthest(first);
      const rest: IExchange = best(others);
      choices.push({ sum: apart[first]![taken]! + rest.sum, takes: [[first, taken], ...rest.takes] });
    }
    const chosen: IExchange = choices.reduce((one, other) => other.sum > one.sum ? other : one);
    known.set(key, chosen);
    return chosen;
  }
  /** The body of the whole catalogue that lies farthest from one. */
  function farthest(body: number): number {
    return ids.reduce(
      (kept: number, _, other) =>
        other !== body && (kept === body || apart[body]![other]! > apart[body]![kept]!) ? other : kept,
      body,
    );
  }
  return new Map(
    best(ids.map((_, index) => index)).takes.map(([one, other]) => [ids[one]!, ids[other]!]),
  );
}

/** Which body each of a subset takes, by their places, and the sum of the distances. */
interface IExchange {
  readonly sum: number;
  readonly takes: readonly (readonly [one: number, other: number])[];
}

const NOTHING: IExchange = { sum: 0, takes: [] };
