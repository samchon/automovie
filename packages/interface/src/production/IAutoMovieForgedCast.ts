import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieConstraintError } from "../validation/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../core/IAutoMovieResult";

/** Validated stand-in models keyed by cast node, retaining each authored model. */
export type IAutoMovieForgedCast =
  | IAutoMovieResult.ISuccess<Record<string, IAutoMovieModel>, IAutoMovieConstraintError>
  | IAutoMovieResult.IFailure<null, IAutoMovieConstraintError>;
