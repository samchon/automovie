import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Map a local point through the contact's rigid rotation and translation. */
export function placeContactPointRigidContactFrames(
  frame: IAutoMovieTransform,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    frame.translation,
    AutoMovieCoreQuaternion.rotateVector(frame.rotation, local),
  );
}
