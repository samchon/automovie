import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { ICoverFace } from "./ICoverFace";

/**
 * The fixed floor target `gap` metres out from a face and `along` metres along
 * its axis from its centre.
 */
export function coverLane(
  face: ICoverFace,
  gap: number,
  along: number,
): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: {
      position: AutoMovieCoreVector3.add(
        face.center,
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(face.axis, along),
          AutoMovieCoreVector3.scale(face.normal, gap),
        ),
      ),
      rotation: AutoMovieCoreQuaternion.identity(),
    },
  };
}
