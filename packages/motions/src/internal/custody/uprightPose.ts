import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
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
  const world: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    frame,
    pose.rotation,
  );
  const correction: IAutoMovieQuaternion = AutoMovieCoreMath.rotationBetween(
    AutoMovieCoreQuaternion.rotateVector(world, up),
    up,
  );
  return {
    position: pose.position,
    rotation: AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreQuaternion.inverse(frame),
      AutoMovieCoreQuaternion.multiply(correction, world),
    ),
  };
}
