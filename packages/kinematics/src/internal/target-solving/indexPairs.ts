import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";

/** List the numbers of some pairs of solids by each of their links and by the statement that asks for them, rising. */
export function indexPairs(
  pairs: readonly AutoMovieKinematicsStatementMeasuring.ISolidPair[],
): IPairIndex {
  const byLink: Map<number, number[]> = new Map();
  const byStatement: Map<number, number[]> = new Map();
  const add = (
    map: Map<number, number[]>,
    key: number,
    number: number,
  ): void => {
    const own: number[] | undefined = map.get(key);
    if (own === undefined) map.set(key, [number]);
    else own.push(number);
  };
  for (const [number, { pair, statement }] of pairs.entries()) {
    add(byLink, pair.a, number);
    if (pair.b !== pair.a) add(byLink, pair.b, number);
    if (statement !== null) add(byStatement, statement, number);
  }
  return { byLink, byStatement };
}

interface IPairIndex {
  readonly byLink: ReadonlyMap<number, readonly number[]>;
  readonly byStatement: ReadonlyMap<number, readonly number[]>;
}
