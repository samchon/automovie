import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Keep an authored prop key's position and align its own +Y to world up. */
export function uprightPose(
  pose: IAutoMovieRigidTransform,
  frame: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const world: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    frame,
    pose.rotation,
  );
  const correction: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    AutoMovieEngineQuaternion.rotateVector(world, up),
    up,
  );
  return {
    position: pose.position,
    rotation: AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(frame),
      AutoMovieEngineQuaternion.multiply(correction, world),
    ),
  };
}
