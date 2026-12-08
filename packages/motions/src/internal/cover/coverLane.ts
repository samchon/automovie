import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
      position: AutoMovieEngineVector3.add(
        face.center,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(face.axis, along),
          AutoMovieEngineVector3.scale(face.normal, gap),
        ),
      ),
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
}
