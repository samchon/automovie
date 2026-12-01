import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/*
 * Whole-body mass centre of the actual solved posture, without foot-support
 * geometry for callers that only need the centre's position.
 * Parameter body: The unchanged body owning its prepared classic mass model.
 * Parameter posture: The actual posture with every limb and digit goal retained.
 * Parameter resolution: Optional exact FK workspace or lazy supplier borrowed
 * from the same synchronous body operation.
 * Parameter projection: Optional genuine same-body ROM projector borrowed only
 * from that synchronous operation; unissued functions keep ordinary
 * admission.
 * Parameter resolved: The cold resolve of this very posture when its caller
 * already holds it, read in place of solving the posture here.
 * Returns: The whole-body centre, world metres.
 */
export function humanBalanceCentre(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
  resolved?: IAutoMoviePose,
): IAutoMovieVector3 {
  const read: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(resolution);
  return AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
    body.massModel,
    body.colliderBones.map(
      resolved ??
        resolveHumanPosture(body, posture, undefined, {}, read).pose,
      read(),
    ),
  );
}
