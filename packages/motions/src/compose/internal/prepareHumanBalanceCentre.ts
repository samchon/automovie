import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";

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
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieVector3 {
  const bones: IHumanPoseBones = preparePoseBones(
    body,
    humanColliderBones(body),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieVector3 => {
    const model: IAutoMovieMotionHumanBody["massModel"] = body.massModel;
    const pose: IAutoMoviePose = resolveHumanPosture(body, posture, undefined, {}).pose;
    return AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(model, bones(pose));
  };
}
