import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export function meetingBearingNormal(
  frame: IAutoMovieRigidTransform,
): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(frame.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
}
