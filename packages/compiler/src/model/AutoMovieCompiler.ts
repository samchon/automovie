import type { IAutoMovieModelQueries } from "@automovie/interface";

import { AutoMovieCompiler as Database } from "../index";

/** Model operations bound to this instance's database. */
export declare class AutoMovieCompiler extends Database {
  readonly model: IAutoMovieModelQueries;
}
