import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGlove } from "./IGlove";

/**
 * Prepare an arm goal that puts the fist's knuckles on a point with the elbow
 * bending toward a hint, the fist continuing the forearm: no wrist rotation
 * is imposed, and the wrist lies the fist socket's distance back along the
 * line from the hint to the point.
 * Parameter socket: The fist socket's place from the wrist.
 * Returns: The arm goal from where the knuckles go and where the elbow bends
 * toward, world metres.
 */
export function prepareHumanGuardGlove(socket: IAutoMovieVector3): IGlove {
  const reach: number = AutoMovieCoreVector3.length(socket);
  return (
    at: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const along: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(at, elbow),
    );
    return {
      point: AutoMovieCoreVector3.subtract(
        at,
        AutoMovieCoreVector3.scale(along, reach),
      ),
      bend: elbow,
    };
  };
}
