import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaceRegions } from "../../typings/IAutoMovieHumanSurfaceRegions";
import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import type { IHumanoidSurfaceProfile } from "./IHumanoidSurfaceProfile";
import type { IHumanoidSurfaceRayTools } from "./IHumanoidSurfaceRayTools";
import { SURFACE_BOUNDARY } from "./SURFACE_BOUNDARY";
import { prepareHumanoidSurfaceRayTools } from "./prepareHumanoidSurfaceRayTools";
import { regionRayOrigin } from "./regionRayOrigin";
import { regionSurfaceRay } from "./regionSurfaceRay";
import { resolveHumanoidSurfaceMirrored } from "./resolveHumanoidSurfaceMirrored";
import { resolveHumanoidSurfaceTwin } from "./resolveHumanoidSurfaceTwin";
import { HUMANOID_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMANOID_SURFACE_REGION_TABLE";

const add = AutoMovieGeometryVector3.add;
const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const length = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

export function prepareResolveHumanoidSurfaceOffset(
  skeleton: IAutoMovieSkeleton,
  profile: IHumanoidSurfaceProfile,
  region: AutoMovieHumanoidRegion,
): (
  tangent: IAutoMovieHumanSurfaces.ITangent,
) => IAutoMovieHumanSurfaces.IFrame {
  const def: IAutoMovieHumanSurfaceRegions.IDefinition | undefined =
    HUMANOID_SURFACE_REGION_TABLE[region];
  if (def === undefined)
    throw new Error(`The region ${region} is not placed by a ray`);
  // A left region's surface point is its right twin's mirrored, the twin's
  // `out` the mirror of this one's, so the two sides stay mirror images.
  const right: AutoMovieHumanoidRegion | undefined =
    resolveHumanoidSurfaceTwin(region);
  if (right !== undefined) {
    const twin: (
      tangent: IAutoMovieHumanSurfaces.ITangent,
    ) => IAutoMovieHumanSurfaces.IFrame =
      prepareResolveHumanoidSurfaceOffset(skeleton, profile, right);
    return (
      tangent: IAutoMovieHumanSurfaces.ITangent,
    ): IAutoMovieHumanSurfaces.IFrame =>
      resolveHumanoidSurfaceMirrored(
        twin({ up: tangent.up, out: -tangent.out }),
      );
  }
  const rays: IHumanoidSurfaceRayTools =
    prepareHumanoidSurfaceRayTools(skeleton, profile);
  const { local, exit, surface } = rays;
  const station: IAutoMovieVector3 = regionRayOrigin(
    profile,
    rays,
    region,
    def.station,
  );
  const { origin, direction } = regionSurfaceRay(
    region,
    station,
    def.direction,
    (o, d) => exit(def.station.bone, o, d),
  );
  const d: IAutoMovieVector3 = normalize(direction);
  const reference: IAutoMovieVector3 =
    Math.abs(d.y) > 0.9 ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 };
  const up: IAutoMovieVector3 = normalize(
    subtract(reference, scale(d, dot(reference, d))),
  );
  const out: IAutoMovieVector3 = cross(up, d);
  const left: IAutoMovieVector3 = exit(def.station.bone, origin, d);
  return (
    tangent: IAutoMovieHumanSurfaces.ITangent,
  ): IAutoMovieHumanSurfaces.IFrame => {
    const ray: IAutoMovieVector3 = subtract(
      add(left, add(scale(up, tangent.up), scale(out, tangent.out))),
      origin,
    );
    const toward: IAutoMovieVector3 =
    length(ray) > SURFACE_BOUNDARY ? ray : d;
    const hit: IHumanoidSurfaceRayTools.ISurfacePoint = surface(
      def.station.bone,
      origin,
      toward,
    );
    return local(def.station.bone, hit.point, hit.normal);
  };
}
