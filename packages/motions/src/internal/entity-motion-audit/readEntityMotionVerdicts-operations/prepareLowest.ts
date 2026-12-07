import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    rest.rotation,
  );
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shape.transform.position,
    rest.position,
  );
  const rotation: IAutoMovieQuaternion = { ...shape.transform.rotation };
  const boundsAt = AutoMovieEnginePhysics.preparePhysicalShapeBoundsFromFrame(
    shape,
  );
  return (world: IAutoMovieRigidTransform): IAutoMovieVector3 => {
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      world.rotation,
      unturn,
    );
    const bounds: ReturnType<typeof boundsAt> = boundsAt(
      AutoMovieEngineVector3.add(
        world.position,
        AutoMovieEngineQuaternion.rotateVector(turn, offset),
      ),
      AutoMovieEngineQuaternion.multiply(turn, rotation),
    );
    return {
      x: (bounds.min.x + bounds.max.x) / 2,
      y: bounds.min.y,
      z: (bounds.min.z + bounds.max.z) / 2,
    };
  };
}
