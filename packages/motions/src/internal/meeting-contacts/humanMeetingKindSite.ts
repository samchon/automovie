import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanMeetingKindSite,
  IAutoMovieMotionMeetingRole,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A site role's region at rest, world metres.
 */
export function humanMeetingKindSite(
  role: IAutoMovieMotionMeetingRole,
  contact: IAutoMovieMotionHumanMeetingKindSite,
): IAutoMovieVector3 {
  const region: IAutoMovieMotionMeetingRole["body"]["surfaces"]["regions"][AutoMovieHumanoidRegion] =
    role.body.surfaces.regions[contact.region];
  return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    region,
  )(role.bones[AutoMovieEngineBoneIndex[region.bone]]!);
}
