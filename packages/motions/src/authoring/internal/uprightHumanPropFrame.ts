import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Keep a prop's origin and align its local up with world up. */
export function uprightHumanPropFrame(
  world: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const correction: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    AutoMovieEngineQuaternion.rotateVector(world.rotation, UP),
    UP,
  );
  return {
    position: world.position,
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(correction, world.rotation),
    ),
  };
}
