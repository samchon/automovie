import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieHumanoidSurfaces, IAutoMovieResolvedBone } from "@automovie/interface";

import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";

/*
 * A region's world point and unit normal, placed on its resolved bone by the
 * engine's surface placement.
 */
export function humanTrunkSurfaceOf(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
  bone: IAutoMovieResolvedBone,
): IHumanTrunkSurface {
  const placed: IAutoMovieHumanoidSurfaces.IPlaceResult =
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(frame, bone);
  return { point: placed.point, normal: placed.normal };
}
