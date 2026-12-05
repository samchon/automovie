import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A unit direction turned from a centre toward another no further than a
 * bound, degrees, on the great circle through both; the centre itself where
 * the two are opposite and no circle is named.
 */
export function prepareHumanContactFreedomCone(
  bound: number,
): (
  centre: IAutoMovieVector3,
  toward: IAutoMovieVector3,
) => IAutoMovieVector3 {
  return (
    centre: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      centre,
      toward,
    );
    const sine: number = AutoMovieEngineVector3.length(axis);
    const angle: number =
      (Math.atan2(sine, AutoMovieEngineVector3.dot(centre, toward)) * 180) /
      Math.PI;
    if (angle <= bound) return toward;
    if (sine < 1e-12) return centre;
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle(
        AutoMovieEngineVector3.scale(axis, 1 / sine),
      )(bound),
      centre,
    );
  };
}
