import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A hand's six named floor directions for one side, unit vectors in the
 * performer's frame before turning by yaw; `out` and `in` mirror about the
 * performer's centreline.
 */
export interface IHumanHandAxes {
  out: Readonly<IAutoMovieVector3>;
  in: Readonly<IAutoMovieVector3>;
  up: Readonly<IAutoMovieVector3>;
  down: Readonly<IAutoMovieVector3>;
  forward: Readonly<IAutoMovieVector3>;
  back: Readonly<IAutoMovieVector3>;
}
