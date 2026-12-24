import type {
  IAutoMovieFilmView,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPairGate } from "./IPairGate";

export interface IPairPlacement {
  readonly type: "pair";
  readonly gate: IPairGate;
  readonly projection: IAutoMovieFilmView.IProjection;
  /** Points of the first and of the second region, world metres. */
  readonly points: readonly [readonly IAutoMovieVector3[], readonly IAutoMovieVector3[]];
}
