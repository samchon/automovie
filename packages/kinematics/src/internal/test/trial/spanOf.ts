import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieInstantReference, IAutoMovieStagingInterval } from "@automovie/interface";

/** From one moment to another, or to the end of the staging. */
export function spanOf(from: IAutoMovieInstantReference, to: IAutoMovieInstantReference | null = null): IAutoMovieStagingInterval {
  return testInputs.spanOf(from, to);
}
