import type { IAutoMovieEnvironmentQueries } from "@automovie/interface";

import { AutoMovieCompiler as ModelCompiler } from "../model";

/** Place models and query terrain without a performance or sequence. */
export declare class AutoMovieCompiler extends ModelCompiler {
  readonly environment: IAutoMovieEnvironmentQueries;
}
