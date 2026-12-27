import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingKeys,
} from "@automovie/interface";

import { StatementWalk } from "../motion-measuring/StatementWalk";
import { boundKeys } from "../motion-measuring/boundKeys";
import type { StatementAsk } from "./StatementAsk";
import { askRange } from "./askRange";

/**
 * The values that keys want at one second.
 *
 * At the moment of a key each coordinate that it names has one. Between two keys only a
 * keyed pace has one, because any other pace is laid as a movement that nobody has to find.
 */
export function askKeys(
  resolved: IAutoMovieResolvedStatement,
  { keys, pace }: AutoMovieResolvedNumbers<IAutoMovieStagingKeys>,
  seconds: Float64Array,
  second: number,
  side: AutoMovieCompilerSide,
): readonly StatementAsk.IValue[] {
  const walk: StatementWalk = new StatementWalk(resolved);
  const named = new Map<string, {
    readonly use: IAutoMovieResolvedCoordinateUse;
    readonly keys: IKeyed[];
    first: number;
    last: number;
  }>();
  for (const { values } of keys) {
    const at: number = seconds[walk.moment()]!;
    for (const key of values) {
      const use: IAutoMovieResolvedCoordinateUse = walk.coordinate();
      const name: string = use.coordinates.join();
      let known = named.get(name);
      if (known === undefined) {
        known = { use, keys: [], first: Infinity, last: -Infinity };
        named.set(name, known);
      }
      // A key that never comes names its coordinate but sets no value or endpoint.
      if (pace.type === "keyed") {
        if (at === Infinity) continue;
        known.first = Math.min(known.first, at);
        known.last = Math.max(known.last, at);
      } else if (at !== second) continue;
      known.keys.push({ second: at, value: key.value, rate: key.rate ?? null });
    }
  }
  return [...named.values()].flatMap(
    ({ use, keys: own, first, last }): readonly StatementAsk.IValue[] => {
      if (pace.type === "keyed") {
        if (second < first || second > last) return [];
        const bound = boundKeys(own, "keyed");
        return [
          { use, asked: askRange({ least: bound, most: bound }, second, side) },
        ];
      }
      const key: IKeyed | undefined = own.at(-1);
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
