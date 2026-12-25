import type { IAutoMovieCompilerUndecided } from "../../errors/IAutoMovieCompilerUndecided";

/** Tested without a proof and without a witness. */
export interface IAutoMovieStagingOutcomeUndecided extends Omit<
  IAutoMovieCompilerUndecided,
  "representation"
> {}
