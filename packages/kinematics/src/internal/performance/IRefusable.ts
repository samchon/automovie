import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "@automovie/interface";

import type { IRefusal } from "./IRefusal";

/** A result whose failure names the actions that cannot be played, beside all errors. */
export type IRefusable<T> =
  | IAutoMovieResult.ISuccess<T, IAutoMovieCompilerFinding>
  | (IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> & { readonly refusals: readonly IRefusal[] });
