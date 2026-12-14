import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { ORIGIN } from "../reference-frames/ORIGIN";
import { STILL_PLACE } from "./STILL_PLACE";
import { STILL_TURN } from "./STILL_TURN";

/** Whether a prop's world motion leaves it where it was. */
export function rests(motion: IAutoMovieRigidTransform): boolean {
  return (
    AutoMovieCoreVector3.length(motion.position) <= STILL_PLACE &&
    AutoMovieCoreQuaternion.angle(motion.rotation, ORIGIN.rotation) <=
      STILL_TURN
  );
}
