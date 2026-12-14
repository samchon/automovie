import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Project a relative position across the sleeve's passage axis. */
export function transverse(
  point: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    point,
    centre,
  );
  return AutoMovieCoreVector3.addScaled(
    delta,
    normal,
    -AutoMovieCoreVector3.dot(delta, normal),
  );
}
