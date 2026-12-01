
import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { humanColliderBones } from "../../posture/internal/HumanColliderPlacement";

/*
 * Prepare one body's actual mass-bearing FK demand for changing postures.
 * Parameter body: The unchanged body owning the canonical profile and classic mass
 * model.
 * Returns: A world-metre mass-centre reader, optionally borrowing its current
 * synchronous operation's exact FK workspace and genuine ROM projector.
 */
export function prepareHumanBalanceCentre(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieVector3 {
  const bones: IHumanPoseBones = preparePoseBones(
    body,
    humanColliderBones(body),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieVector3 => {
    const read: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution(resolution);
    const model: IAutoMovieMotionHumanBody["massModel"] = body.massModel;
    const pose: IAutoMoviePose = resolveHumanPosture(body, posture, undefined, {}, read).pose;
    return AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(model, bones(pose, read()));
  };
}
