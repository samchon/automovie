import type { IAutoMovieStagingResult } from "@automovie/interface";

import { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IRateRow } from "./IRateRow";
import { softenRows } from "./softenRows";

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
    let sum: number = 0;
    for (let unknown: number = 0; unknown < change.length; ++unknown)
      sum += change[unknown]! * centre[unknown]!;
    return sum;
  };
  let first: number = 0;
  return AutoMovieKinematicsRankedProgram.solve({
    size,
    weights: size === weights.length
      ? weights
      : Float64Array.from(
          { length: size },
          (_, place: number): number => weights[place] ?? 1,
        ),
    start: null,
    rounds: Math.max(200, 10 * (size + rows.length)),
    ranks: asked.map(
      (own: readonly IRateRow[]): AutoMovieKinematicsRankedProgram.IRank => {
        const matrix: Float64Array = new Float64Array(size * own.length);
        const lower = new Float64Array(own.length);
        const upper = new Float64Array(own.length);
        own.forEach(({ change, least, most }, index: number): void => {
          matrix.set(wide[first + index]!, size * index);
          const value: number = about(change);
          lower[index] = least - value;
          upper[index] = most - value;
        });
        first += own.length;
        return {
          matrix,
          weights: Float64Array.from(own, ({ weight }): number => weight),
          lower,
          upper,
        };
      },
    ),
  });
}
