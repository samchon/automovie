import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingKeys,
} from "@automovie/interface";

import { curveOfKeys } from "../motion-addition/curveOfKeys";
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
): readonly StatementAsk.IValue[] {
  const walk: StatementWalk = new StatementWalk(resolved);
  const named = new Map<string, {
    readonly use: IAutoMovieResolvedCoordinateUse;
    readonly keys: IKeyed[];
    first: number;
    last: IKeyed | null;
    here?: IKeyed;
  }>();
  for (const { values } of keys) {
    const at: number = seconds[walk.moment()]!;
    for (const key of values) {
      const use: IAutoMovieResolvedCoordinateUse = walk.coordinate();
      const name: string = use.coordinates.join();
      let known = named.get(name);
      if (known === undefined) {
        known = { use, keys: [], first: Infinity, last: null };
        named.set(name, known);
      }
      // A key that never comes names its coordinate but sets no value or endpoint.
      if (at === Infinity) continue;
      if (pace.type !== "keyed" && at !== second &&
          (purpose === "measure" || use.coordinates.length !== 1 ||
            (pace.type !== "even" && pace.type !== "eased"))) continue;
      const entry = { second: at, value: key.value, rate: key.rate ?? null };
      known.keys.push(entry);
      if (at === second) known.here = entry;
      known.first = Math.min(known.first, at);
      // As in curveOfKeys, the later declaration at the same second wins.
      if (known.last === null || at >= known.last.second) known.last = entry;
    }
  }
  return [...named.values()].flatMap(
    ({ use, keys: own, first, last, here: key }): readonly StatementAsk.IValue[] => {
      if (pace.type === "keyed") {
        if (last === null || second < first || second > last.second) return [];
        const bound = boundKeys(own, "keyed");
        return [
          {
            use,
            asked: askRange({ least: bound, most: bound }, second, side),
            ...(second === last.second && last.rate === null && { inferredRate: true as const }),
          },
        ];
      }
      if (!key && last !== null && first < second && second < last.second &&
          (pace.type === "even" || pace.type === "eased")) {
        const curve = curveOfKeys(own, pace);
        if (typeof curve !== "object" || curve === null) return [];
        const [value, rate] = cubicFrom(curve, 0, second);
        return [{ use, asked: { least: value!, most: value!, leastRate: rate!, mostRate: rate! } }];
      }
      if (key === undefined) return [];
      const rate: number = key.rate ?? 0;
      return [
        {
          use,
          ...(key.rate === null && { placeOnly: true as const }),
          asked: {
            least: key.value,
            most: key.value,
            leastRate: rate,
            mostRate: rate,
          },
        },
      ];
    },
  );
}

/** One value of a coordinate with its second. */
interface IKeyed {
  readonly second: number;
  readonly value: number;
  readonly rate: number | null;
}
