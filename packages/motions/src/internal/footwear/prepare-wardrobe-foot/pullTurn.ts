import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export function pullTurn(
  from: IAutoMovieRigidTransform["rotation"],
  to: IAutoMovieRigidTransform["rotation"],
  axis: IAutoMovieVector3,
): number {
  const local = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(from),
    to,
  );
  return (360 / Math.PI) * Math.atan2(AutoMovieEngineVector3.dot(local, axis), local.w);
}
