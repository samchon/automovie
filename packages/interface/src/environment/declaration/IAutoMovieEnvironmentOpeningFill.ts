import type { IAutoMovieEnvironmentOpeningFillModel } from "./IAutoMovieEnvironmentOpeningFillModel";
import type { IAutoMovieEnvironmentOpeningFillVoid } from "./IAutoMovieEnvironmentOpeningFillVoid";

/** What an opening holds, which gives its size. */
export type IAutoMovieEnvironmentOpeningFill =
  | IAutoMovieEnvironmentOpeningFillVoid
  | IAutoMovieEnvironmentOpeningFillModel;
