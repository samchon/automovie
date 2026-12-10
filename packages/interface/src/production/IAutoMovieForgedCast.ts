import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieConstraintError } from "../validation/IAutoMovieConstraintError";
import type { IAutoMovieValidation } from "../validation/IAutoMovieValidation";

/** Validated stand-in models keyed by cast node, retaining each authored model. */
export type IAutoMovieForgedCast = IAutoMovieValidation<
  Record<string, IAutoMovieModel>,
  IAutoMovieConstraintError
>;
