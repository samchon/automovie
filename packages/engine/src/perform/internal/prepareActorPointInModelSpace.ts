import {
  IAutoMovieVector3,
  type IAutoMovieActorWorldFrame,
  type IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * Prepare an actor's rigid world frame to express world metre points in its model
 * frame. The frame has translation and a quaternion rotation, with no scale.
 */
export function prepareActorPointInModelSpace(
  frame: IAutoMovieActorWorldFrame,
): (world: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  return (world: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(world, frame.position),
    );
}
