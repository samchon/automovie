import type { IAutoMoviePropSpec } from "../harness/IAutoMoviePropSpec";
import type { IAutoMovieConstraintError } from "../validation/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../core/IAutoMovieResult";

/** Admission of the authored prop spec against its model and articulation rules. */
export type IAutoMovieForgedProp =
  | IAutoMovieResult.ISuccess<IAutoMoviePropSpec, IAutoMovieConstraintError>
  | IAutoMovieResult.IFailure<null, IAutoMovieConstraintError>;
