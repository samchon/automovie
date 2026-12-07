import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Project the shoulder-to-point offset perpendicular to the unit swivel axis. */
export function prepareHumanBendSideAcross(
  shoulder: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      shoulder,
    );
    return AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(axis, AutoMovieEngineVector3.dot(v, axis)),
    );
  };
}
