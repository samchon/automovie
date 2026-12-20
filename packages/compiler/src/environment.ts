import type { IAutoMovieEnvironmentQueries } from "@automovie/interface";

import type { AutoMovieCompiler } from "./index";

/** Place models and query terrain without a performance or sequence. */
export declare namespace AutoMovieCompilerEnvironment {
  function from(source: AutoMovieCompiler.IEntry | AutoMovieCompiler.IPin): IAutoMovieEnvironmentQueries;
}
