import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_SURFACE_REGION_LIST } from "../humanoid-rom/HUMAN_SURFACE_REGION_LIST";
import type { IHumanoidSurfaceFrame } from "./IHumanoidSurfaceFrame";
import type { IHumanoidSurfaceProfile } from "./IHumanoidSurfaceProfile";
import type { IHumanoidSurfaceRayTools } from "./IHumanoidSurfaceRayTools";
import type { IHumanoidSurfaceSegment } from "./IHumanoidSurfaceSegment";
import { humanoidDigitSurfaces } from "./humanoidDigitSurfaces";
import { humanoidSurfaceExtents } from "./humanoidSurfaceExtents";
import { isHumanoidSurfaceMirror } from "./isHumanoidSurfaceMirror";
import { prepareHumanoidSurfaceRayTools } from "./prepareHumanoidSurfaceRayTools";
import { regionSurfaceRay } from "./regionSurfaceRay";
import { resolveHumanoidSurfaceCentred } from "./resolveHumanoidSurfaceCentred";
import { resolveHumanoidSurfaceMedian } from "./resolveHumanoidSurfaceMedian";
import { resolveHumanoidSurfaceMirrored } from "./resolveHumanoidSurfaceMirrored";
import { resolveHumanoidSurfaceTwin } from "./resolveHumanoidSurfaceTwin";

const prepareLerp = AutoMovieGeometryVector3.prepareLerp;

/**
 * Find every region of a body in the frame of the bone that carries it.
 *
 * @param rest Place of each link in the T-pose, in the world of the solids.
 * @param missing Supply a receiver for partial results. Without one a failed region throws.
 */
export function resolveHumanoidSurfaces(
  rest: ReadonlyMap<string, IAutoMovieRigidTransform>,
  profile: IHumanoidSurfaceProfile,
  missing?: (region: string, error: unknown) => void,
): Record<string, IHumanoidSurfaceFrame> {
  const { at, bounds, local, station, exit, surface }: IHumanoidSurfaceRayTools =
    prepareHumanoidSurfaceRayTools(rest, profile);
  const regions: Record<string, IHumanoidSurfaceFrame> = {};
  for (const { region, definition } of HUMAN_SURFACE_REGION_LIST) {
    const { bone } = definition.station;
    try {
      const ray = regionSurfaceRay(
        definition,
        station(definition.station),
        (o, d) => exit(bone, o, d),
      );
      const hit: IHumanoidSurfaceRayTools.ISurfacePoint = surface(
        bone,
        ray.origin,
        ray.direction,
      );
      regions[region] = local(bone, hit.point, hit.normal);
    } catch (error) {
      if (!missing) throw error;
      missing(region, error);
    }
  }

  // What the body stands, sits and holds with faces the floor in the T-pose.
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  try {
    const pelvis = bounds("hips");
    regions.seat = local(
      "hips",
      { x: 0, y: pelvis.min.y, z: (pelvis.min.z + pelvis.max.z) / 2 },
      down,
    );
  } catch (error) {
    if (!missing) throw error;
    missing("seat", error);
  }
  for (const Side of ["Left", "Right"] as const) {
    const bone = (name: string): string => `${Side.toLowerCase()}${name}`;
    try {
      const middle: IAutoMovieVector3 = prepareLerp(
        at(bone("Hand")).position,
        at(bone("MiddleProximal")).position,
      )(0.5);
      regions[`palm${Side}`] =
        local(bone("Hand"), exit(bone("Hand"), middle, down), down);
    } catch (error) {
      if (!missing) throw error;
      missing(`palm${Side}`, error);
    }
    try {
      const foot = bounds(bone("Foot"));
      const front = profile.segments.some(
        (x: IHumanoidSurfaceSegment): boolean => x.bone === bone("Toes"),
      )
        ? bounds(bone("Toes"))
        : foot;
      const under = (z: number): IHumanoidSurfaceFrame =>
        local(
          bone("Foot"),
          { x: at(bone("Foot")).position.x, y: foot.min.y, z },
          down,
        );
      regions[`sole${Side}`] = under((foot.min.z + front.max.z) / 2);
      regions[`heel${Side}`] = under(foot.min.z);
    } catch (error) {
      if (!missing) throw error;
      missing(`sole${Side}`, error);
      missing(`heel${Side}`, error);
    }
  }
  Object.assign(
    regions,
    humanoidDigitSurfaces({ at, local, surface }, profile, missing),
  );
  // Each region's extent about its point.
  const radii: Record<string, number> =
    humanoidSurfaceExtents(regions, at, bounds);
  for (const name of Object.keys(regions))
    regions[name] = { ...regions[name], radius: radii[name] };
  // Each side of a body has its own measures, so a left frame that differs
  // from the mirrored right one stays. One that differs by rounding alone
  // becomes the exact mirror.
  for (const name of Object.keys(regions)) {
    const right: string | undefined =
      resolveHumanoidSurfaceTwin(name);
    if (right === undefined || !regions[right]) continue;
    const mirror: IHumanoidSurfaceFrame =
      resolveHumanoidSurfaceMirrored(regions[right]);
    if (isHumanoidSurfaceMirror(regions[name], mirror)) regions[name] = mirror;
  }
  // A median frame is its own mirror image, so its lateral components are
  // nought to the bit: a left act mirrored to the right reads the very
  // frame a right act does, whatever the rounding of the rays.
  for (const name of Object.keys(regions))
    if (resolveHumanoidSurfaceMedian(name))
      regions[name] =
        resolveHumanoidSurfaceCentred(
          regions[name],
        );
  return regions;
}
