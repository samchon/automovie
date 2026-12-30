import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { curveOfKeys } from "../motion-addition/curveOfKeys";
import { cubicFrom } from "../motion-measuring/cubicFrom";
import { listKeys } from "./listKeys";

/** Read the rows of a statement once. Only an interior value needs a curve. */
export function prepareKeyed(resolved: IAutoMovieResolvedStatement, seconds: Float64Array): {
  readonly keys: ReturnType<typeof listKeys>;
  /** Outer bounds only. Rows can have gaps and different endpoints. */
  readonly first: number;
  readonly last: number;
  has(second: number, held?: boolean): boolean;
  /** Only the last arriving scalar key can specify the rate at a cut. */
  hasRate(second: number, coordinate: number): boolean;
  waiting(second: number): ReadonlySet<number>;
  read(second: number, purpose?: "solve" | "measure"): ReadonlyMap<number, IWanted>;
} {
  const keys = listKeys(resolved);
  const pace = resolved.statement.type === "keys" ? resolved.statement.pace : null;
  const between = pace?.type === "keyed" || pace?.type === "eased" || pace?.type === "even";
  const rows = new Map<string, IRow>();
  const named = new Set<number>();
  let first: number = Infinity;
  let last: number = -Infinity;
  for (const key of keys) {
    for (const coordinate of key.use.coordinates) named.add(coordinate);
    const second = seconds[key.moment]!;
    if (second === Infinity) continue;
    const { coordinates } = key.use;
    first = Math.min(first, second);
    last = Math.max(last, second);
    const name = coordinates.join();
    let row = rows.get(name);
    if (!row) {
      row = { coordinates, own: new Map(), first: second, last: second };
      rows.set(name, row);
    }
    row.first = Math.min(second, row.first);
    row.last = Math.max(second, row.last);
    row.own.set(second, key);
  }

  function holds(row: IRow, second: number, held = false): boolean {
    return between && (pace?.type === "keyed" || (held && row.coordinates.length === 1))
      ? row.first <= second && second <= row.last
      : row.own.has(second);
  }

  return {
    keys,
    first,
    last,
    has(second: number, held = false): boolean {
      for (const row of rows.values())
        if (row.coordinates.length && holds(row, second, held)) return true;
      return false;
    },
    hasRate(second: number, coordinate: number): boolean {
      return (rows.get(String(coordinate))?.own.get(second)?.rate ?? null) !== null;
    },
    waiting(second: number): ReadonlySet<number> {
      // An unreachable key still names its coordinates. Any active row for one
      // of them suffices, even when another row shares the coordinate.
      const waiting = new Set(named);
      for (const row of rows.values())
        if (holds(row, second))
          for (const coordinate of row.coordinates) waiting.delete(coordinate);
      return waiting;
    },
    read(second: number, purpose: "solve" | "measure" = "solve"): ReadonlyMap<number, IWanted> {
      const wanted = new Map<number, IWanted>();
      for (const row of rows.values()) {
        if (!holds(row, second, purpose === "solve")) continue;
        const own = row.own.get(second);
        let one: IWanted;
        if (row.coordinates.length !== 1) one = { value: null, rate: null };
        else if (own) one = { value: own.value, rate: own.rate };
        else {
          if (!row.curve) {
            const curve = curveOfKeys(Array.from(row.own, ([at, { value, rate }]) =>
              ({ second: at, value, rate })), pace?.type === "even" || pace?.type === "eased" ? pace : "keyed");
            if (curve === null || typeof curve === "number") continue;
            row.curve = curve;
          }
          const [value, rate] = cubicFrom(row.curve, 0, second);
          one = { value: value!, rate: rate! };
        }
        for (const coordinate of row.coordinates) wanted.set(coordinate, one);
      }
      return wanted;
    },
  };
}

type IKey = ReturnType<typeof listKeys>[number];

interface IRow {
  readonly own: Map<number, IKey>;
  readonly coordinates: IKey["use"]["coordinates"];
  first: number;
  last: number;
  curve?: IAutoMovieStagedCurve;
}

/** What a row of keys wants of one coordinate at one second. */
interface IWanted {
  /** Its value, or `null` when it is one of several that share a value. */
  readonly value: number | null;

  /** Its rate alone, or `null` when it shares one and at a key that states none. */
  readonly rate: number | null;
}
