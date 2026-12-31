import type { IAutoMoviePartPort } from "@automovie/interface";

import type { Point } from "./Point";
import type { Turn } from "./Turn";

/** One rigid place. */
export interface Place {
  readonly at: Point;
  readonly turn?: Turn;
  readonly accepts?: IAutoMoviePartPort["accepts"];
  readonly fit?: IAutoMoviePartPort["fit"];
}
