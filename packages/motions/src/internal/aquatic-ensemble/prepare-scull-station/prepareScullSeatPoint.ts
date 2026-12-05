import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";

/** Prepare the center of a seat measured from its front edge. */
export function prepareScullSeatPoint(
  depth: number,
): (point: IAutoMovieVector3, turn: IAutoMovieQuaternion) => IAutoMovieVector3 {
  const center: IAutoMovieVector3 = { x: 0, y: 0, z: -depth / 2 };
  return (
    point: IAutoMovieVector3,
    turn: IAutoMovieQuaternion,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      point,
      AutoMovieEngineQuaternion.rotateVector(turn, center),
    );
}
