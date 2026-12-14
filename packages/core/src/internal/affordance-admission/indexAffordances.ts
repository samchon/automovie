import type { IAutoMovieAffordance } from "@automovie/interface";

/** Index a model's affordances by id. */
export function indexAffordances(
  affordances: readonly IAutoMovieAffordance[],
): ReadonlyMap<string, IAutoMovieAffordance> {
  return new Map(
    affordances.map(
      (affordance: IAutoMovieAffordance): [string, IAutoMovieAffordance] => [
        affordance.id,
        affordance,
      ],
    ),
  );
}
