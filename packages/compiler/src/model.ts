import type { IAutoMovieModelQueries } from "@automovie/interface";

import type { AutoMovieCompiler } from "./index";

/** Install model operations on the source database without loading film. */
export declare namespace AutoMovieCompilerModel {
  function from(source: AutoMovieCompiler.IEntry | AutoMovieCompiler.IPin): IAutoMovieModelQueries;
}
