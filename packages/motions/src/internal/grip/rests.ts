import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { STILL_PLACE } from "./STILL_PLACE";
import { IDENTITY } from "./IDENTITY";
import { STILL_TURN } from "./STILL_TURN";

/** Whether a prop's world motion leaves it where it was. */
export function rests(motion: IAutoMovieRigidTransform): boolean {
  return (
    AutoMovieEngineVector3.length(motion.position) <= STILL_PLACE &&
    AutoMovieEngineQuaternion.angle(motion.rotation, IDENTITY.rotation) <=
      STILL_TURN
  );
}
