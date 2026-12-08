import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Map a local point through the contact's rigid rotation and translation. */
export function placeContactPointRigidContactFrames(
  frame: IAutoMovieTransform,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.translation,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, local),
  );
}
