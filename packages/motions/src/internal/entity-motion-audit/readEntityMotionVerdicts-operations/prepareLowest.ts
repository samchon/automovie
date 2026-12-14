import {
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Lowest } from "./Lowest";

/**
 * A solid's lowest point in the world, following the same carrier as its
 * drawn part. The resting shape is already expressed in the model frame.
 */
export function prepareLowest(
  part: IAutoMovieModelPart | undefined,
  shape: IAutoMoviePhysicalShape,
  rest: IAutoMovieRigidTransform,
): Lowest {
  const transform: IAutoMovieModelPart["transform"] | undefined = part?.transform;
  if (transform === null || transform === undefined) return (): null => null;
  const unturn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    rest.rotation,
  );
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    shape.transform.position,
    rest.position,
  );
  const rotation: IAutoMovieQuaternion = { ...shape.transform.rotation };
  const boundsAt = AutoMovieCorePhysics.preparePhysicalShapeBoundsFromFrame(
    shape,
  );
  return (world: IAutoMovieRigidTransform): IAutoMovieVector3 => {
    const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      world.rotation,
      unturn,
    );
    const bounds: ReturnType<typeof boundsAt> = boundsAt(
      AutoMovieCoreVector3.add(
        world.position,
        AutoMovieCoreQuaternion.rotateVector(turn, offset),
      ),
      AutoMovieCoreQuaternion.multiply(turn, rotation),
    );
    return {
      x: (bounds.min.x + bounds.max.x) / 2,
      y: bounds.min.y,
      z: (bounds.min.z + bounds.max.z) / 2,
    };
  };
}
