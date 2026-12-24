import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaceRegions } from "../../typings/IAutoMovieHumanSurfaceRegions";
import type { IHumanoidSurfaceProfile } from "./IHumanoidSurfaceProfile";
import type { IHumanoidSurfaceRayTools } from "./IHumanoidSurfaceRayTools";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const add = AutoMovieGeometryVector3.add;

/*
 * A ray begins at the provider's neutral anatomical station when present.
 * Full surfaces and tangent offsets use the same origin and collider normal.
 */
export function regionRayOrigin(
  profile: IHumanoidSurfaceProfile,
  rays: IHumanoidSurfaceRayTools,
  region: AutoMovieHumanoidRegion,
  station: IAutoMovieHumanSurfaceRegions.IDefinition["station"],
): IAutoMovieVector3 {
  const ear: IAutoMovieVector3 | undefined = profile.earRayOrigin;
  if (ear === undefined || (region !== "earLeft" && region !== "earRight"))
    return rays.station(station);
  const head = rays.at("head");
  return add(head.worldPosition, rotateVector(head.worldRotation, ear));
}
