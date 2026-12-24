import type { IAutoMovieModelYieldCord } from "./IAutoMovieModelYieldCord";
import type { IAutoMovieModelYieldSheet } from "./IAutoMovieModelYieldSheet";
import type { IAutoMovieModelYieldSqueeze } from "./IAutoMovieModelYieldSqueeze";

/** How a part gives way under load. */
export type IAutoMovieModelYield =
  | IAutoMovieModelYieldSqueeze
  | IAutoMovieModelYieldSheet
  | IAutoMovieModelYieldCord;
