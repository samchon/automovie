import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/*
 * Whole-body mass centre of the actual solved posture, without foot-support
 * geometry for callers that only need the centre's position.
 * Parameter body: The unchanged body owning its prepared classic mass model.
 * Returns: The reader of the whole-body centre, world metres, of an actual
 * posture with every limb and digit goal retained. A caller that already holds
 * the cold resolve of this very posture passes it, read in place of solving
 * the posture here.
 */
export function prepareHumanBalanceCentre(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolved?: IAutoMoviePose,
) => IAutoMovieVector3 {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
    body.massModel,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolved?: IAutoMoviePose,
  ): IAutoMovieVector3 =>
    place(body.colliderBones.map(resolved ?? resolve(posture).pose));
}
