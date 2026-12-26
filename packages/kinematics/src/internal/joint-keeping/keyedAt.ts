import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { listKeys } from "./listKeys";

/**
 * Tell which coordinates a row of keys wants at a second, and what it wants of each.
 *
 * It is a key's own second, or any second between two keys of a keyed pace. Between the keys
 * of another pace nothing is wanted, because the pace alone leads there. Between keyed ones
 * the value lies on the straight line, which is where a solve may start and no demand.
 */
export function keyedAt(
  resolved: IAutoMovieResolvedStatement,
  seconds: Float64Array,
  second: number,
): ReadonlyMap<number, IWanted> {
  const { statement } = resolved;
  const wanted: Map<number, IWanted> = new Map();
  if (statement.type !== "keys") return wanted;
  const rows: Map<string, ReturnType<typeof listKeys>[number][]> = new Map();
  for (const key of listKeys(resolved)) {
    if (Number.isNaN(seconds[key.moment]!)) continue;
    const name: string = key.use.coordinates.join();
    let row = rows.get(name);
    if (row === undefined) {
      row = [];
      rows.set(name, row);
    }
    row.push(key);
  }
  for (const row of rows.values()) {
    let own: ReturnType<typeof listKeys>[number] | undefined;
    for (let i: number = row.length - 1; i >= 0; --i) {
      if (seconds[row[i]!.moment] === second) {
        own = row[i]!;
        break;
      }
    }
    const { coordinates } = row[0]!.use;
    const isAlone: boolean = coordinates.length === 1;
    let one: IWanted;
    if (own !== undefined)
      one =
        { value: isAlone ? own.value : null, rate: isAlone ? own.rate : null };
    else {
      if (statement.pace.type !== "keyed") continue;
      let next: number = -1;
      for (let i: number = 0; i < row.length; ++i) {
        if (seconds[row[i]!.moment]! > second) {
          next = i;
          break;
        }
      }
      if (next < 1) continue;
      const [before, after] = [row[next - 1]!, row[next]!];
      const [from, to] = [seconds[before.moment]!, seconds[after.moment]!];
      const share: number = (second - from) / (to - from);
      one =
        { value: isAlone ? before.value + share * (after.value - before.value) : null, rate: null };
    }
    for (let i: number = 0; i < coordinates.length; ++i)
      wanted.set(coordinates[i]!, one);
  }
  return wanted;
}

/** What a row of keys wants of one coordinate at one second. */
interface IWanted {
  /** Its value, or `null` when it is one of several that share a value. */
  readonly value: number | null;

  /** Its rate where a key states one alone for it, or `null`. */
  readonly rate: number | null;
}
