import type { IAutoMovieStagingResult, IAutoMovieWorkObserver } from "@automovie/interface";

import { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IRateRow } from "./IRateRow";
import { softenRows } from "./softenRows";
import { withPoseScratch } from "./withPoseScratch";

/**
 * Find the rates nearest to some others that serve rows by their ranks.
 *
 * @param weights Cost of the square of each rate.
 * @param centre The rates from which the program counts. Its step is the change from them.
 * @param softness How much each row gives way, by row over all ranks. Its step has one more place
 *   for each soft row, behind the rates. Absent, none does.
 */
export function rankRates(
  asked: readonly (readonly IRateRow[])[],
  weights: Float64Array,
  centre: Float64Array,
  softness: Float64Array | null = null,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<AutoMovieKinematicsRankedProgram.IStep> {
  const rows: readonly IRateRow[] = asked.flat();
  const plain: readonly Float64Array[] = rows.map(
    ({ change }: IRateRow): Float64Array => change,
  );
  const wide: readonly Float64Array[] = softness === null
    ? plain
    : softenRows(plain, softness);
  const size: number = wide[0]?.length ?? weights.length;
  const about = (change: Float64Array): number => {
    if (work && change.length) {
      work.debit("operations", change.length);
      work.debit("traversed", 2 * change.byteLength);
    }
    let sum: number = 0;
    for (let unknown: number = 0; unknown < change.length; ++unknown)
      sum += change[unknown]! * centre[unknown]!;
    return sum;
  };
  return withPoseScratch(work, (allocate) => {
    let first = 0;
    const costs = size === weights.length ? weights : allocate(size);
    if (costs !== weights) {
      costs.set(weights);
      costs.fill(1, weights.length);
    }
    return AutoMovieKinematicsRankedProgram.solve({
      size,
      weights: costs,
      start: null,
      rounds: Math.max(200, 10 * (size + rows.length)),
      ranks: asked.map((own): AutoMovieKinematicsRankedProgram.IRank => {
        const matrix = allocate(size * own.length);
        const lower = allocate(own.length);
        const upper = allocate(own.length);
        const factors = allocate(own.length);
        own.forEach(({ change, least, most, weight }, index) => {
          const row = wide[first + index]!;
          if (work && row.length) work.debit("traversed", 2 * row.byteLength);
          matrix.set(row, size * index);
          const value = about(change);
          lower[index] = least - value;
          upper[index] = most - value;
          factors[index] = weight;
        });
        first += own.length;
        return { matrix, weights: factors, lower, upper };
      }),
    }, work);
  });
}
