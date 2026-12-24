import type {
  IAutoMovieFilmView,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISingleGate } from "./ISingleGate";

export interface ISinglePlacement {
  readonly type: "single";
  readonly gate: ISingleGate;
  readonly projection: IAutoMovieFilmView.IProjection;
  readonly points: readonly IAutoMovieVector3[];
}
