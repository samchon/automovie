import type { IAutoMovieAffordance } from "@automovie/interface";

/** The rest, posed, and optionally articulated reads of a named prop affordance. */
export interface IHumanObjectAffordanceReader {
  rest: IAutoMovieAffordance | undefined;
  posed: (affordances: readonly IAutoMovieAffordance[]) => IAutoMovieAffordance | undefined;
  articulated: ((travel: Readonly<Record<string, number>>) => IAutoMovieAffordance | undefined) | undefined;
}
