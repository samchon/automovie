import type {
  IAutoMovieBodyMeasure,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePhysicalProfile,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { bodyRegionBones as regionBones } from "../../internal/actor-targets/bodyRegionBones";
import type { IHumanoidNeutralBounds as INeutral } from "../../internal/humanoid-body-measure/IHumanoidNeutralBounds";
import type { IMeasuredBody as IMeasured } from "../../internal/humanoid-body-measure/IMeasuredBody";
import { measureHumanoidBody as measure } from "../../internal/humanoid-body-measure/measureHumanoidBody";
import { measureHumanoidBodyWithSurfaces as combined } from "../../internal/humanoid-body-measure/measureHumanoidBodyWithSurfaces";
import { GRIP_RADIUS } from "../../internal/humanoid-surfaces/GRIP_RADIUS";
import { HUMANOID_SKIN_GIVE as give } from "../../internal/humanoid-surfaces/HUMANOID_SKIN_GIVE";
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

/** Anatomical measurements, bone-local contact frames and their posed locations. */
export namespace AutoMovieHumanSurfaceOperations {
  export type IHumanoidNeutralBounds = INeutral;
  export type IMeasuredBody = IMeasured;
  export const HUMANOID_SKIN_GIVE = give;
  export const HUMANOID_GRIP_RADIUS = GRIP_RADIUS;
  export const bodyRegionBones = regionBones;
  export const humanoidDigitBones = digitBones;
  export const humanoidDigitSurfaces = digitSurfaces;
  export const humanoidSurfaceExtents = extents;

  /** Read the rest body's measures in metres and kilograms. */
  export function measureHumanoidBody(
    skeleton: IAutoMovieSkeleton,
    profile: IAutoMoviePhysicalProfile,
    neutral?: readonly IHumanoidNeutralBounds[],
  ): IAutoMovieBodyMeasure {
    return measure(skeleton, profile, neutral);
  }

  /** Measure and locate contact surfaces using one set of bounds and hulls. */
  export const measureHumanoidBodyWithSurfaces = combined;

  /** Resolve regions and sockets in the frame of each carrying bone. */
  export function resolveHumanoidSurfaces(
    skeleton: IAutoMovieSkeleton,
    profile: IAutoMoviePhysicalProfile,
    neutral?: readonly IHumanoidNeutralBounds[],
  ): IAutoMovieHumanoidSurfaces.ISurfaces {
    return surfaces(skeleton, profile, neutral);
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
