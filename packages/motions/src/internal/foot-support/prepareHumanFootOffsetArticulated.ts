import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_FOOT_OFFSET_FLEXION } from "./HUMAN_FOOT_OFFSET_FLEXION";

/**
 * The unchanged joint translation after the socket's actual toe rotation.
 */
export function prepareHumanFootOffsetArticulated(
  joint: IAutoMovieVector3,
  point: IAutoMovieVector3,
): (toes: number) => IAutoMovieVector3 {
  return (toes: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      joint,
      AutoMovieEngineQuaternion.rotateVector(
        HUMAN_FOOT_OFFSET_FLEXION(toes),
        point,
      ),
    );
}
