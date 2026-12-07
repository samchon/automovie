import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareHipJoints } from "../../rider-placement/equestrian/prepareHipJoints";

/**
 * Prepare the root that puts a tilted posture's hip joints' middle at a
 * place.
 * Parameter body: The body.
 * Returns: A reader of the root, world metres, from the tilted posture whose
 * heading and pelvis count and the hip joints' middle, world metres.
 */
export function prepareCrawlRootForHips(
  body: IAutoMovieMotionHumanBody,
): (
  tilted: IAutoMovieMotionHumanPosture,
  hips: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const hipJoints = prepareHipJoints(body);
  return (
    tilted: IAutoMovieMotionHumanPosture,
    hips: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const joints = hipJoints(
      { x: 0, y: 0, z: 0 },
      humanPostureHeading(tilted),
      tilted.joints.hips,
    );
    return AutoMovieEngineVector3.subtract(
      hips,
      AutoMovieEngineVector3.prepareLerp(joints.left, joints.right)(0.5),
    );
  };
}
