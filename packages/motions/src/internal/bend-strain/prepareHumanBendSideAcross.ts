import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Project the shoulder-to-point offset perpendicular to the unit swivel axis. */
export function prepareHumanBendSideAcross(
  shoulder: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const v: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      point,
      shoulder,
    );
    return AutoMovieCoreVector3.subtract(
      v,
      AutoMovieCoreVector3.scale(axis, AutoMovieCoreVector3.dot(v, axis)),
    );
  };
}
