import { readClipRow } from "../clip-fitting/readClipRow";
import type { ICoordinateRule } from "./ICoordinateRule";
import type { ICoordinateSpread } from "./ICoordinateSpread";
import type { IRigBox } from "./IRigBox";
import { steepestRow } from "./steepestRow";

/**
 * Bound the values of all coordinates within a part of a box, and how far each goes.
 *
 * A follower of a table goes along the rows that its leader passes. Where the leader
 * itself follows several parameters, one of them changes which rows another one passes.
 * Then the steepest row counts everywhere, so that the ways by each parameter alone add
 * up to no less than the way by all.
 */
export function spreadCoordinates({ coordinates, parameters, still }: IRigBox, from: Float64Array, to: Float64Array): ICoordinateSpread {
  const low: Float64Array = still.slice(), high: Float64Array = still.slice(), way: Float64Array = new Float64Array(still.length);
  for (const [index, coordinate] of parameters.entries()) {
    low[coordinate] = from[index]!;
    high[coordinate] = to[index]!;
    way[coordinate] = to[index]! - from[index]!;
  }
  const { rules } = coordinates;
  for (const { coordinate, leaders, factors, constant, rows } of rules) {
    if (rows === null) {
      low[coordinate] = constant;
      high[coordinate] = constant;
      for (const [index, leader] of leaders.entries()) {
        const one: number = factors[index]! * low[leader]!, other: number = factors[index]! * high[leader]!;
        low[coordinate]! += Math.min(one, other);
        high[coordinate]! += Math.max(one, other);
        way[coordinate]! += Math.abs(factors[index]!) * way[leader]!;
      }
      continue;
    }
    const leader: number = leaders[0]!;
    const passed: number[] = [readClipRow(rows, 2, low[leader]!, 1)];
    for (let row: number = 0; row < rows.length; row += 2)
      if (rows[row]! > low[leader]! && rows[row]! < high[leader]!) passed.push(rows[row + 1]!);
    passed.push(readClipRow(rows, 2, high[leader]!, 1));
    low[coordinate] = Math.min(...passed);
    high[coordinate] = Math.max(...passed);
    way[coordinate] = sources(leader).size > 1
      ? steepestRow(rows) * way[leader]!
      : passed.reduce((sum, value, index) => index === 0 ? sum : sum + Math.abs(value - passed[index - 1]!), 0);
  }
  return { low, high, way };

  /** The parameters from which the value of a coordinate comes. A table before it counts like several. */
  function sources(coordinate: number): ReadonlySet<number> {
    const rule: ICoordinateRule | undefined = rules.find((one) => one.coordinate === coordinate);
    if (rule === undefined) return new Set([coordinate]);
    const read: ReadonlySet<number> = new Set(rule.leaders.flatMap((leader) => [...sources(leader)]));
    return rule.rows === null ? read : new Set([...read, coordinate]);
  }
}
