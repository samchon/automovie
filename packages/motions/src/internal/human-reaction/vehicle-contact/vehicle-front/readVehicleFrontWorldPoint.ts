import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

/**
 * A car-frame point in the world.
 * Parameter frame: The car's world frame.
 * Parameter point: Car-frame metres.
 * Returns: World metres.
 */
export function readVehicleFrontWorldPoint(
  frame: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, point),
  );
}
