import type { IAutoMovieResolvedStatement, IAutoMovieStagedCurve } from "@automovie/interface";

import { curveOfKeys } from "../motion-addition/curveOfKeys";
import { cubicFrom } from "../motion-measuring/cubicFrom";
import { listKeys } from "./listKeys";

/**
 * Tell which coordinates a row of keys wants at a second, and what it wants of each.
 *
 * It is a key's own second, or any second between two keys of a keyed pace. Between the keys
 * of another pace nothing is wanted, because the pace alone leads there. Between keyed ones
 * the value and its rate are those of the way by which the row is measured. A solve may start there.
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
    if (seconds[key.moment] === Infinity) continue;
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
      const way: IAutoMovieStagedCurve | number | null = curveOfKeys(
        row.map(({ moment, value, rate }) => ({ second: seconds[moment]!, value, rate })),
      );
      if (way === null || typeof way === "number") continue;
      if (second < way.times[0]! || way.times.at(-1)! < second) continue;
      const [value, rate] = cubicFrom(way, 0, second);
      one = { value: isAlone ? value! : null, rate: isAlone ? rate! : null };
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

  /** Its rate alone, or `null` when it shares one and at a key that states none. */
  readonly rate: number | null;
}
