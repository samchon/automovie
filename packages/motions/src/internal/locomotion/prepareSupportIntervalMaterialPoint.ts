import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Carry two achieved endpoint points in their common material frame. Their
 * residual at each solved key stays the same, while the material carries the
 * interval point through its actual intermediate translations and turns.
 * Parameter endpoints: The material's world frames at the two solved keys.
 * Parameter points: The achieved world points at those same keys.
 * Returns: The carried point at a full material frame and eased pose share.
 */
export function prepareSupportIntervalMaterialPoint(
  endpoints: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform],
  points: readonly [IAutoMovieVector3, IAutoMovieVector3],
): (frame: IAutoMovieRigidTransform, ratio: number) => IAutoMovieVector3 {
  function local(
    frame: IAutoMovieRigidTransform,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
      AutoMovieEngineVector3.subtract(point, frame.position),
    );
  }
  const between: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      local(endpoints[0], points[0]),
      local(endpoints[1], points[1]),
    );
  return (frame, ratio) =>
    AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, between(ratio)),
    );
}
