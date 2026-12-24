import type { IAutoMovieResult } from "@automovie/interface";

import type { IFilmFinding } from "../diagnostics/IFilmFinding";

/**
 * A value of film and what is wrong with it.
 *
 * Where `Fallback` admits a value, a failure brings the nearest one that can be
 * drawn, and its caller goes on with it and hands the findings on. A failure
 * with null leaves nothing to draw.
 */
export type IFilmResult<Value, Fallback = null> = IAutoMovieResult<Value, IFilmFinding, Fallback>;
