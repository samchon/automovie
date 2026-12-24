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
  const named: Map<string, { readonly use: IAutoMovieResolvedCoordinateUse; readonly keys: IKeyed[] }> = new Map();
  for (const { values } of keys) {
    const at: number = seconds[walk.moment()]!;
    for (const { value, rate } of values) {
      const use: IAutoMovieResolvedCoordinateUse = walk.coordinate();
      const name: string = use.coordinates.join();
      const known = named.get(name) ?? { use, keys: [] };
      known.keys.push({ second: at, value, rate: rate ?? null });
      named.set(name, known);
    }
  }
  return [...named.values()].flatMap(
    ({ use, keys: own }): readonly StatementAsk.IValue[] => {
      if (pace.type === "keyed") {
        const times: readonly number[] = own.map(
          (key: IKeyed): number => key.second,
        );
        if (second < Math.min(...times) || second > Math.max(...times))
          return [];
        const bound = boundKeys(own);
        return [
          { use, asked: askRange({ least: bound, most: bound }, second, side) },
        ];
      }
      const key: IKeyed | undefined = own.filter((one: IKeyed): boolean => one.second === second).at(
        -1,
      );
      if (key === undefined) return [];
      const rate: number = key.rate ?? 0;
      return [
        {
          use,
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
