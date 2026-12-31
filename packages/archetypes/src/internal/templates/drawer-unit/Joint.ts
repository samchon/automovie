import type { IAutoMoviePartAxis } from "@automovie/interface";

import type { Point } from "./Point";
import type { Turn } from "./Turn";

/** One member joint in the model rest frame. */
export interface Joint {
  readonly type: IAutoMoviePartAxis["type"];
  readonly at: Point;
  readonly turn?: Turn;
  readonly range: IAutoMoviePartAxis["range"];
  readonly home?: IAutoMoviePartAxis["home"];
  readonly drive?: IAutoMoviePartAxis["drive"];
  readonly when?: IAutoMoviePartAxis["when"];
}
