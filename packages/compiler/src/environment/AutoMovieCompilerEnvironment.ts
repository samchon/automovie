import type { IAutoMovieEnvironmentQueries } from "@automovie/interface";

import { AutoMovieCompilerModel } from "../model";

/** Place models and query terrain without a performance or sequence. */
export declare class AutoMovieCompilerEnvironment extends AutoMovieCompilerModel {
  readonly environment: IAutoMovieEnvironmentQueries;
}
