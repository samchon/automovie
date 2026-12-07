import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";

/**
 * The centre of mass of a posture.
 * Parameter body: The body.
 * Parameter model: Its mass model.
 * Parameter posture: The posture.
 * Parameter projection: Optional genuine same-body direct ROM projector borrowed
 * only during this synchronous reading.
 * Returns: World metres.
 */
export function prepareCentre(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const canonical: boolean = model === body.massModel;
  let requested: readonly AutoMovieHumanoidBone[];
  if (canonical) requested = body.colliders.bones;
  else {
    const massBones: AutoMovieHumanoidBone[] = [];
    for (const segment of model.segments)
      if (!massBones.includes(segment.bone)) massBones.push(segment.bone);
    requested = massBones;
  }
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
  > =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const pose: IAutoMoviePose = resolve(posture).pose;
    const bones: IAutoMovieResolvedBones = read(pose);
    return place(bones);
  };
}
