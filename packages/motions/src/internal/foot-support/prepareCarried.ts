import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Endpoint } from "./Endpoint";
import type { IRectangle } from "./IRectangle";

/**
 * A rectangle carried by a prop's rigid motion from its entry frame to
 * `frame`.
 * Parameter shape: The rectangle at entry.
 * Parameter carrier: The prop whose motion carries it, at entry.
 * Returns: A reader of the rectangle for that prop's frame at the key.
 */
export function prepareCarried(
  shape: Endpoint,
  carrier: Endpoint,
): (frame: IAutoMovieRigidTransform) => IRectangle {
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    carrier.propFrame.rotation,
  );
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    shape.origin,
    carrier.propFrame.position,
  );
  return (frame: IAutoMovieRigidTransform): IRectangle => {
    const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      frame.rotation,
      inverse,
    );
    return {
      origin: AutoMovieCoreVector3.add(
        frame.position,
        AutoMovieCoreQuaternion.rotateVector(turn, offset),
      ),
      rotation: AutoMovieCoreQuaternion.multiply(turn, shape.rotation),
    };
  };
}
