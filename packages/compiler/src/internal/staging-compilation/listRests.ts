import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { DIRECTIONS } from "./DIRECTIONS";
import { addressKey } from "./addressKey";

/**
 * List where the contacts of a movement have come to rest, so that a later leg keeps them there.
 *
 * @param read The staging as it was read.
 * @param settled The same one with the places that its steps have chosen.
 * @returns For each such relation, by `addressKey`, one number for each of `DIRECTIONS`. Only those
 *   of directions that rest count.
 */
export function listRests(read: IAutoMovieResolvedStaging, settled: IAutoMovieResolvedStaging): ReadonlyMap<string, Float64Array> {
  return new Map(
    read.statements.flatMap(({ address, statement }, number): readonly (readonly [string, Float64Array])[] => {
      const chosen = settled.statements[number]!.statement;
      if (statement.type !== "relation" || chosen.type !== "relation") return [];
      const rested = DIRECTIONS.filter((name) => statement.hold?.[name]?.type === "rested");
      const values: Float64Array = Float64Array.from(DIRECTIONS, (name) => {
        const direction = chosen.hold?.[name];
        // A value that changes over the time is stated, so no rest has chosen it.
        return direction?.type === "held" && typeof direction.value === "number" ? direction.value : Number.NaN;
      });
      const isChosen: boolean = rested.length > 0 && rested.every((name) => !Number.isNaN(values[DIRECTIONS.indexOf(name)]!));
      return isChosen ? [[addressKey(address), values]] : [];
    }),
  );
}
