import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Shortest radial approach to a round handle, expressed in the goal frame. */
export function roundGripApproach(
  toHandle: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  frame: IAutoMovieQuaternion,
): IAutoMovieVector3 | undefined {
  const normal: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    toHandle,
    axis,
    -AutoMovieCoreVector3.dot(toHandle, axis),
  );
  if (!(AutoMovieCoreVector3.length(normal) > 0)) return undefined;
  return AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(frame),
    AutoMovieCoreVector3.normalize(normal),
  );
}
