import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const asked: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(
      AutoMovieEngineQuaternion.normalize(goal.rotation!),
    ),
    { x: 0, y: 1, z: 0 },
  );
  return degrees(
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.normalize(reached),
        asked,
      ),
    ).y,
  );
}
