import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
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
 * Returns: A world-metre mass-centre reader.
 */
export function prepareHumanBalanceCentre(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const bones: IHumanPoseBones = preparePoseBones(
    body,
    humanColliderBones(body),
  );
  const centre: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      body.massModel,
    );
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    centre(bones(resolveHumanPosture(body, posture).pose));
}
