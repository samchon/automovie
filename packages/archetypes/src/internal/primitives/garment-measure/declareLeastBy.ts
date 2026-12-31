import type { IAutoMovieGarmentLeastBy } from "@automovie/interface";

/** Select a value by its least key, taking the first at a tie. */
export function declareLeastBy(
  values: readonly IAutoMovieGarmentLeastBy.ICandidate[],
): IAutoMovieGarmentLeastBy {
  return { type: "leastBy", values };
}
