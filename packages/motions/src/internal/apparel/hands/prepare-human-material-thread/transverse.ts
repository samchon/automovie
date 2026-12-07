import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Project a relative position across the sleeve's passage axis. */
export function transverse(
  point: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    point,
    centre,
  );
  return AutoMovieEngineVector3.addScaled(
    delta,
    normal,
    -AutoMovieEngineVector3.dot(delta, normal),
  );
}
