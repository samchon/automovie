import { AutoMovieCoreBoneIndex, AutoMovieCoreKinematics } from "@automovie/core";
import type { IAutoMovieHumanoidSurfaces, IAutoMovieVector3 } from "@automovie/interface";
import type { IMeetingContactRole } from "./IMeetingContactRole";

/**
 * Where a role's contact is before it moves: its hand, or its site.
 *
 * @param met The role where it stands.
 * @returns World metres.
 */
export function readMeetingRest(met: IMeetingContactRole): IAutoMovieVector3 {
  const { role, side, contact }: IMeetingContactRole = met;
  if (contact.type === "hand")
    return role.bones[AutoMovieCoreBoneIndex[`${side}Hand`]]!.worldPosition;
  const region: IAutoMovieHumanoidSurfaces.IFrame =
    role.body.surfaces.regions[contact.region];
  return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    region,
  )(role.bones[AutoMovieCoreBoneIndex[region.bone]]!);
}
