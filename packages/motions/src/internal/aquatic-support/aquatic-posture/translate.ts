import { AutoMovieEngineVector3 } from "@automovie/engine";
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
            about: AutoMovieEngineVector3.add(
              posture.rotation.about,
              AutoMovieEngineVector3.subtract(root, posture.root),
            ),
          },
  };
}
