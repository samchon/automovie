import type { IAutoMovieMotionMeetingRole, IAutoMovieMotionHumanMeetingKindSite, IAutoMovieVector3, AutoMovieHumanoidRegion } from "@automovie/interface";
import { AutoMovieEngineKinematics, AutoMovieEngineBoneIndex } from "@automovie/engine";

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
