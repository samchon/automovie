import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { degrees } from "./degrees";

/**
 * How far a reached hand carries the vessel's asked axis, degrees: the asked
 * rotation's axis is the up turned back by it, read again through the reached
 * rotation.
 */
export function angle(
  reached: IAutoMovieQuaternion,
  goal: IAutoMovieHumanLimbGoal,
): number {
  const asked: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(
      AutoMovieCoreQuaternion.normalize(goal.rotation!),
    ),
    { x: 0, y: 1, z: 0 },
  );
  return degrees(
    AutoMovieCoreVector3.normalize(
      AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.normalize(reached),
        asked,
      ),
    ).y,
  );
}
