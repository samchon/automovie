import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { GRIP_RADIUS } from "../../internal/humanoid-surfaces/GRIP_RADIUS";
import { HUMANOID_SKIN_GIVE as give } from "../../internal/humanoid-surfaces/HUMANOID_SKIN_GIVE";
import type { IHumanoidSurfaceProfile } from "../../internal/humanoid-surfaces/IHumanoidSurfaceProfile";
import { humanoidDigitBones as digitBones } from "../../internal/humanoid-surfaces/humanoidDigitBones";
import { humanoidDigitSurfaces as digitSurfaces } from "../../internal/humanoid-surfaces/humanoidDigitSurfaces";
import { humanoidSurfaceExtents as extents } from "../../internal/humanoid-surfaces/humanoidSurfaceExtents";
import { prepareResolveHumanoidSurfaceNormal as normal } from "../../internal/humanoid-surfaces/prepareResolveHumanoidSurfaceNormal";
import { prepareResolveHumanoidSurfaceOffset as offset } from "../../internal/humanoid-surfaces/prepareResolveHumanoidSurfaceOffset";
import { prepareResolveHumanoidSurfacePlace as place } from "../../internal/humanoid-surfaces/prepareResolveHumanoidSurfacePlace";
import { prepareResolveHumanoidSurfacePoint as point } from "../../internal/humanoid-surfaces/prepareResolveHumanoidSurfacePoint";
import { prepareResolveHumanoidSurfacePointNormal as pointNormal } from "../../internal/humanoid-surfaces/prepareResolveHumanoidSurfacePointNormal";
import { resolveHumanoidSurfaceCentred as centred } from "../../internal/humanoid-surfaces/resolveHumanoidSurfaceCentred";
import { resolveHumanoidSurfaceMedian as median } from "../../internal/humanoid-surfaces/resolveHumanoidSurfaceMedian";
import { resolveHumanoidSurfaceMirrored as mirrored } from "../../internal/humanoid-surfaces/resolveHumanoidSurfaceMirrored";
import { resolveHumanoidSurfaceRayed as rayed } from "../../internal/humanoid-surfaces/resolveHumanoidSurfaceRayed";
import { resolveHumanoidSurfaceTwin as twin } from "../../internal/humanoid-surfaces/resolveHumanoidSurfaceTwin";
import { resolveHumanoidSurfaces as surfaces } from "../../internal/humanoid-surfaces/resolveHumanoidSurfaces";
import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";

/** Bone-local contact frames of a body and their posed locations. */
export namespace AutoMovieHumanSurfaceOperations {
  export const HUMANOID_SKIN_GIVE = give;
  export const HUMANOID_GRIP_RADIUS = GRIP_RADIUS;
  export const humanoidDigitBones = digitBones;
  export const humanoidDigitSurfaces = digitSurfaces;
  export const humanoidSurfaceExtents = extents;

  /**
   * Resolve regions and sockets in the frame of each carrying bone.
   *
   * @param rest Place of each link in the T-pose, in the world of the solids.
   */
  export function resolveHumanoidSurfaces(
    rest: ReadonlyMap<string, IAutoMovieRigidTransform>,
    profile: IHumanoidSurfaceProfile,
    neutral?: readonly IAutoMoviePhysicalShapeBounds.IResult[],
  ): IAutoMovieHumanSurfaces.ISurfaces {
    return surfaces(rest, profile, neutral);
  }

  export const prepareResolveHumanoidSurfacePoint = point;
  export const prepareResolveHumanoidSurfaceNormal = normal;
  export const prepareResolveHumanoidSurfacePointNormal = pointNormal;
  export const prepareResolveHumanoidSurfacePlace = place;
  export const prepareResolveHumanoidSurfaceOffset = offset;
  export const resolveHumanoidSurfaceRayed = rayed;
  export const resolveHumanoidSurfaceTwin = twin;
  export const resolveHumanoidSurfaceMedian = median;
  export const resolveHumanoidSurfaceCentred = centred;
  export const resolveHumanoidSurfaceMirrored = mirrored;
}
