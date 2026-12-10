import type { IAutoMoviePropSpec } from "../harness/IAutoMoviePropSpec";
import type { IAutoMovieConstraintError } from "../validation/IAutoMovieConstraintError";
import type { IAutoMovieValidation } from "../validation/IAutoMovieValidation";

/** Admission of the authored prop spec against its model and articulation rules. */
export type IAutoMovieForgedProp = IAutoMovieValidation<
  IAutoMoviePropSpec,
  IAutoMovieConstraintError
>;
