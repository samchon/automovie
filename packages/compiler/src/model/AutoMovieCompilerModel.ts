import type { IAutoMovieModelQueries } from "@automovie/interface";

import { AutoMovieCompiler } from "../AutoMovieCompiler";

/** Model operations bound to this instance's database. */
export declare class AutoMovieCompilerModel extends AutoMovieCompiler {
  readonly model: IAutoMovieModelQueries;
}
