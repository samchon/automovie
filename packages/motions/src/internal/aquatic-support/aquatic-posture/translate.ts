import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Place the root at a world point and carry any world-space rotation pivot
 * with it.
 */
export function translate(
  posture: IAutoMovieMotionHumanPosture,
  root: IAutoMovieVector3,
): IAutoMovieMotionHumanPosture {
  return {
    ...posture,
    root,
    rotation:
      posture.rotation === undefined
        ? undefined
        : {
            ...posture.rotation,
            about: AutoMovieCoreVector3.add(
              posture.rotation.about,
              AutoMovieCoreVector3.subtract(root, posture.root),
            ),
          },
  };
}
