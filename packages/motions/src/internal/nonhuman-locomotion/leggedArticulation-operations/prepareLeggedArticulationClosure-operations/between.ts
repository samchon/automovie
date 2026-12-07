import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The least rotation carrying one direction onto another. */
export function between(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(from);
  const b: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(to);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(a, b);
  const sine: number = AutoMovieEngineVector3.length(axis);
  if (sine === 0) return { x: 0, y: 0, z: 0, w: 1 };
  return AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.scale(axis, 1 / sine),
  )((Math.atan2(sine, AutoMovieEngineVector3.dot(a, b)) * 180) / Math.PI);
}
