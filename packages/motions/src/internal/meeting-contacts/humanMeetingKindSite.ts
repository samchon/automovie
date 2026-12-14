import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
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
  return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    region,
  )(role.bones[AutoMovieCoreBoneIndex[region.bone]]!);
}
