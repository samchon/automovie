import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
  AutoMovieEngineBoneIndex,
} from "@automovie/engine";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/**
 * The entry's hips' world point.
 * Parameter body: The dancer's body.
 * Parameter entry: The entry posture.
 * Returns: World metres.
 */
export function balletPositionsHips(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    entry.root,
    AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(entry),
      body.rest[AutoMovieEngineBoneIndex.hips]!,
    ),
  );
}
