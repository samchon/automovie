import type { IAutoMovieStagingResult } from "@automovie/interface";

import { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IRateRow } from "./IRateRow";

/**
 * Find the rates nearest to some others that serve rows by their ranks.
 *
 * @param weights Cost of the square of each rate.
 * @param centre The rates from which the program counts. Its step is the change from them.
 */
export function rankRates(
  asked: readonly (readonly IRateRow[])[],
  weights: Float64Array,
  centre: Float64Array,
): IAutoMovieStagingResult<AutoMovieKinematicsRankedProgram.IStep> {
  const size: number = weights.length;
  const about = (change: Float64Array): number => change.reduce(
    (sum: number, share: number, unknown: number): number => sum + share * centre[unknown]!,
    0,
  );
  return AutoMovieKinematicsRankedProgram.solve({
    size,
    weights,
    start: null,
    rounds: Math.max(200, 10 * (size + asked.flat().length)),
    ranks: asked.map(
      (own: readonly IRateRow[]): AutoMovieKinematicsRankedProgram.IRank => {
        const matrix: Float64Array = new Float64Array(size * own.length);
        own.forEach(({ change }: IRateRow, index: number): void =>
          matrix.set(change, size * index),
        );
        return {
          matrix,
          weights: Float64Array.from(own, ({ weight }): number => weight),
          lower: Float64Array.from(
            own,
            ({ change, least }): number => least - about(change),
          ),
          upper: Float64Array.from(
            own,
            ({ change, most }): number => most - about(change),
          ),
        };
      },
    ),
  });
}
