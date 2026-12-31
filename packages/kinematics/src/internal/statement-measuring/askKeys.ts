import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingKeys,
} from "@automovie/interface";

import { curveOfKeys } from "../motion-addition/curveOfKeys";
import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { boundKeys } from "../motion-measuring/boundKeys";
import { cubicFrom } from "../motion-measuring/cubicFrom";
import type { StatementAsk } from "./StatementAsk";
import { askRange } from "./askRange";

/**
 * The values that keys want at one second.
 *
 * At the moment of a key each coordinate that it names has one. Between keys
 * an intervening solve also reads the value and rate of an even or eased axis.
 * Measuring the statement alone leaves that interval to the motion.
 */
export function askKeys(
  resolved: IAutoMovieResolvedStatement,
  { keys, pace }: AutoMovieResolvedNumbers<IAutoMovieStagingKeys>,
  seconds: Float64Array,
  second: number,
  side: AutoMovieCompilerSide,
  purpose: "solve" | "measure" = "solve",
  plans?: askKeys.Plans,
): readonly StatementAsk.IValue[] {
  let axes = plans?.get(resolved);
  if (!axes) {
    axes = collect(resolved, keys, seconds);
    plans?.set(resolved, axes);
  }
  return axes.flatMap((axis): readonly StatementAsk.IValue[] => {
    const { use, keys: own, first, last, here } = axis;
    if (last === null || second < first || second > last.second) return [];
    if (pace.type === "keyed") {
      axis.bound ??= boundKeys(own, "keyed");
      const bound = axis.bound;
      return [{
        use,
        asked: askRange({ least: bound, most: bound }, second, side),
        ...(second === last.second && last.rate === null && { inferredRate: true as const }),
      }];
    }
    const key = here.get(second);
    if (key) {
      const rate = key.rate ?? 0;
      return [{
        use,
        ...(key.rate === null && { placeOnly: true as const }),
        asked: { least: key.value, most: key.value, leastRate: rate, mostRate: rate },
      }];
    }
    if (purpose !== "solve" || use.coordinates.length !== 1 ||
      (pace.type !== "even" && pace.type !== "eased") ||
      second === first || second === last.second) return [];
    if (axis.curve === undefined) axis.curve = curveOfKeys(own, pace);
    const curve = axis.curve;
    if (typeof curve !== "object" || curve === null) return [];
    const [value, rate] = cubicFrom(curve, 0, second);
    return [{ use, asked: { least: value!, most: value!, leastRate: rate!, mostRate: rate! } }];
  });
}

export declare namespace askKeys {
  /** One immutable schedule, indexed by the declaration that owns the moments. */
  export type Plans = Map<IAutoMovieResolvedStatement, readonly IAxis[]>;
}

interface IAxis {
  readonly use: IAutoMovieResolvedCoordinateUse;
  readonly keys: IKeyed[];
  readonly here: Map<number, IKeyed>;
  first: number;
  last: IKeyed | null;
  bound?: IMeasureBound;
  curve?: ReturnType<typeof curveOfKeys>;
}

function collect(
  resolved: IAutoMovieResolvedStatement,
  keys: AutoMovieResolvedNumbers<IAutoMovieStagingKeys>["keys"],
  seconds: Float64Array,
): readonly IAxis[] {
  const walk: StatementWalk = new StatementWalk(resolved);
  const named = new Map<string, IAxis>();
  for (const { values } of keys) {
    const at: number = seconds[walk.moment()]!;
    for (const key of values) {
      const use: IAutoMovieResolvedCoordinateUse = walk.coordinate();
      const name: string = use.coordinates.join();
      let known = named.get(name);
      if (known === undefined) {
        known = { use, keys: [], first: Infinity, last: null, here: new Map() };
        named.set(name, known);
      }
      // A key that never comes names its coordinate but sets no value or endpoint.
      if (at === Infinity) continue;
      const entry = { second: at, value: key.value, rate: key.rate ?? null };
      known.keys.push(entry);
      known.here.set(at, entry);
      known.first = Math.min(known.first, at);
      // As in curveOfKeys, the later declaration at the same second wins.
      if (known.last === null || at >= known.last.second) known.last = entry;
    }
  }
  return [...named.values()];
}

/** One value of a coordinate with its second. */
interface IKeyed {
  readonly second: number;
  readonly value: number;
  readonly rate: number | null;
}
