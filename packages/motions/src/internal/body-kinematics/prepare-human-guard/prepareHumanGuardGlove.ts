import { AutoMovieEngineVector3 } from "@automovie/engine";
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
  const reach: number = AutoMovieEngineVector3.length(socket);
  return (
    at: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(at, elbow),
    );
    return {
      point: AutoMovieEngineVector3.subtract(
        at,
        AutoMovieEngineVector3.scale(along, reach),
      ),
      bend: elbow,
    };
  };
}
