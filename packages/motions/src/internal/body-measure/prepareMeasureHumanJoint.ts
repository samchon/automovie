import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/** Bind a rest joint in the root frame for placement at each posture. */
export function prepareMeasureHumanJoint(
  body: Pick<IAutoMovieMotionHumanBody, "rest">,
  bone: AutoMovieHumanoidBone = "hips",
): (
  posture: Pick<
    IAutoMovieMotionHumanPosture,
    "root" | "yaw" | "pitch" | "roll"
  >,
) => IAutoMovieVector3 {
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex[bone]]!;
  return (
    posture: Pick<
      IAutoMovieMotionHumanPosture,
      "root" | "yaw" | "pitch" | "roll"
    >,
  ): IAutoMovieVector3 =>
    AutoMovieEngineRigidTransform.preparePoint({
      position: posture.root,
      rotation: humanPostureHeading(posture),
    })(rest);
}
