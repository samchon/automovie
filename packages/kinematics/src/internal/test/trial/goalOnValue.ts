import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieInstantReference, IAutoMovieStagingGoal } from "@automovie/interface";

/** The wish that a coordinate lies within a spread of a value at one moment. */
export function goalOnValue(props: {
  readonly id: string;
  readonly at: IAutoMovieInstantReference;
  readonly body: string;
  readonly of: string;
  readonly axis: string;
  readonly value: number;
  readonly spread: number;
}): IAutoMovieStagingGoal {
  return testInputs.goalOnValue(props);
}
