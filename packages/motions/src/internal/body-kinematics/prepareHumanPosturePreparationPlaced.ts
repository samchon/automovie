import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPosturePreparationPlaced } from "../jump/IHumanPosturePreparationPlaced";
import type { IHumanPosturePreparationPrepared } from "../posture-curves/IHumanPosturePreparationPrepared";
import { prepareHumanPosturePreparationBones } from "./prepareHumanPosturePreparationBones";
import { prepareHumanPosturePreparationTranslated } from "./prepareHumanPosturePreparationTranslated";

/**
 * Place a prepared solve at a world-metre centre of mass.
 * Parameter body: The body the preparations were solved for.
 * Parameter model: Its mass model.
 * Parameter requested: The bones the model reads.
 * Returns: The stage of a preparation, which gives the reader of the placed
 * solve at a centre.
 */
export function prepareHumanPosturePreparationPlaced(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
  requested: readonly AutoMovieHumanoidBone[],
): (
  prepared: IHumanPosturePreparationPrepared,
) => (centre: IAutoMovieVector3) => IHumanPosturePreparationPlaced {
  const bones: ReturnType<typeof prepareHumanPosturePreparationBones> =
    prepareHumanPosturePreparationBones(body, requested);
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
  return (
    prepared: IHumanPosturePreparationPrepared,
  ): ((centre: IAutoMovieVector3) => IHumanPosturePreparationPlaced) => {
    const com: IAutoMovieVector3 = place(bones(prepared));
    const raw: IAutoMovieMotionHumanPosture = prepared.source.raw;
    const apart: IAutoMovieVector3 = {
      x: com.x - raw.root.x,
      y: com.y - raw.root.y,
      z: com.z - raw.root.z,
    };
    const translated = prepareHumanPosturePreparationTranslated(prepared);
    return (centre: IAutoMovieVector3): IHumanPosturePreparationPlaced =>
      translated({
        x: centre.x - apart.x,
        y: centre.y - apart.y,
        z: centre.z - apart.z,
      });
  };
}
