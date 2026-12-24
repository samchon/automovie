import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanoidSurfaceRays,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanoidNeutralBounds } from "../humanoid-body-measure/IHumanoidNeutralBounds";

import { GRIP_RADIUS } from "./GRIP_RADIUS";
import type { IHumanoidSurfaceProfile } from "./IHumanoidSurfaceProfile";
import type { IHumanoidSurfaceRayTools } from "./IHumanoidSurfaceRayTools";
import type { IHumanoidSurfaceSegment } from "./IHumanoidSurfaceSegment";
import { KNUCKLE_RADIUS } from "./KNUCKLE_RADIUS";
import { SURFACE_BOUNDARY } from "./SURFACE_BOUNDARY";
import { humanoidDigitSurfaces } from "./humanoidDigitSurfaces";
import { humanoidSurfaceExtents } from "./humanoidSurfaceExtents";
import { prepareHumanoidSurfaceRayTools } from "./prepareHumanoidSurfaceRayTools";
import { regionRayOrigin } from "./regionRayOrigin";
import { regionSurfaceRay } from "./regionSurfaceRay";
import { resolveHumanoidSurfaceCentred } from "./resolveHumanoidSurfaceCentred";
import { resolveHumanoidSurfaceMedian } from "./resolveHumanoidSurfaceMedian";
import { resolveHumanoidSurfaceMirrored } from "./resolveHumanoidSurfaceMirrored";
import { resolveHumanoidSurfaceTwin } from "./resolveHumanoidSurfaceTwin";

const HUMANOID_SURFACE_REGION_LIST = AutoMovieGeometryKinematicsOperations.HUMANOID_SURFACE_REGION_LIST;
const add = AutoMovieGeometryVector3.add;
const normalize = AutoMovieGeometryVector3.normalize;
const prepareLerp = AutoMovieGeometryVector3.prepareLerp;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

export function resolveHumanoidSurfaces(
  skeleton: IAutoMovieSkeleton,
  profile: IHumanoidSurfaceProfile,
  neutral?: readonly IHumanoidNeutralBounds[],
  callHulls?: Map<IAutoMoviePhysicalShapeHull, IAutoMoviePhysicalHullFaces.IHull>,
): IAutoMovieHumanoidSurfaces.ISurfaces {
  const rays: IHumanoidSurfaceRayTools =
    prepareHumanoidSurfaceRayTools(skeleton, profile, neutral, callHulls);
  const { at, bounds, local, exit, surface } = rays;

  const regions = {} as Record<
    AutoMovieHumanoidRegion,
    IAutoMovieHumanoidSurfaces.IFrame
  >;
  for (const {
    region: name,
    definition: def,
  } of HUMANOID_SURFACE_REGION_LIST) {
    const origin: IAutoMovieVector3 = regionRayOrigin(
      profile,
      rays,
      name,
      def.station,
    );
    const ray = regionSurfaceRay(name, origin, def.direction,
      (o, d) => exit(def.station.bone, o, d));
    const hit: IAutoMovieHumanoidSurfaceRays.ISurfacePoint = surface(
      def.station.bone, ray.origin, ray.direction,
    );
    regions[name] = local(def.station.bone, hit.point, hit.normal);
  }

  const sockets = {} as Record<
    AutoMovieHumanoidSocket,
    IAutoMovieHumanoidSurfaces.IFrame
  >;
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  for (const Side of ["Left", "Right"] as const) {
    const side: string = Side.toLowerCase();
    function bone(name: string): AutoMovieHumanoidBone {
      return `${side}${name}` as AutoMovieHumanoidBone;
    }
    const fingers: IAutoMovieVector3 = normalize(
      subtract(
        at(bone("MiddleProximal")).worldPosition,
        at(bone("Hand")).worldPosition,
      ),
    );
    const palmOrigin: IAutoMovieVector3 = prepareLerp(
      at(bone("Hand")).worldPosition,
      at(bone("MiddleProximal")).worldPosition,
    )(0.5);
    const palm: IAutoMovieVector3 = exit(bone("Hand"), palmOrigin, down);
    sockets[`palm${Side}` as AutoMovieHumanoidSocket] = local(
      bone("Hand"),
      palm,
      down,
      fingers,
    );
    const knuckle: IAutoMovieVector3 = at(bone("MiddleProximal")).worldPosition;
    sockets[`grip${Side}` as AutoMovieHumanoidSocket] = local(
      bone("Hand"),
      add(
        exit(bone("Hand"), knuckle, down),
        scale(down, GRIP_RADIUS),
      ),
      down,
      forward,
    );
    sockets[`fist${Side}` as AutoMovieHumanoidSocket] = local(
      bone("Hand"),
      add(
        knuckle,
        scale(fingers, KNUCKLE_RADIUS),
      ),
      fingers,
      down,
    );
    const foot = bounds(bone("Foot"));
    const ankle: IAutoMovieVector3 = at(bone("Foot")).worldPosition;
    const toes: IAutoMovieVector3 = at(bone("Toes")).worldPosition;
    const jointed: boolean = profile.segments.some(
      (x: IHumanoidSurfaceSegment): boolean => x.bone === bone("Toes"),
    );
    const front = jointed ? bounds(bone("Toes")) : foot;
    function sole(z: number): IAutoMovieVector3 {
      return {
        x: ankle.x,
        y: foot.min.y,
        z,
      };
    }
    sockets[`heel${Side}` as AutoMovieHumanoidSocket] = local(
      bone("Foot"),
      sole(foot.min.z),
      down,
      forward,
    );
    sockets[`ball${Side}` as AutoMovieHumanoidSocket] = local(
      bone("Foot"),
      { x: toes.x, y: foot.min.y, z: toes.z },
      down,
      forward,
    );
    sockets[`toe${Side}` as AutoMovieHumanoidSocket] = local(
      jointed ? bone("Toes") : bone("Foot"),
      { x: ankle.x, y: foot.min.y, z: front.max.z },
      down,
      forward,
    );
    sockets[`sole${Side}` as AutoMovieHumanoidSocket] = local(
      bone("Foot"),
      sole((foot.min.z + front.max.z) / 2),
      down,
      forward,
    );
    // The instep: the dorsum where a ray up from midway between the ankle
    // and the toe joint leaves the foot's shapes.
    sockets[`instep${Side}` as AutoMovieHumanoidSocket] = local(
      bone("Foot"),
      exit(bone("Foot"), prepareLerp(ankle, toes)(0.5), up),
      up,
      forward,
    );
  }
  const pelvis = bounds("hips");
  sockets.seat = local(
    "hips",
    { x: 0, y: pelvis.min.y, z: (pelvis.min.z + pelvis.max.z) / 2 },
    down,
    forward,
  );

  // Contact points the body presents are regions too: the palm, the sole,
  // the heel and the seat take their sockets' points, and each digit's tip
  // and pad ride its distal phalanx.
  regions.seat = { ...sockets.seat };
  for (const Side of ["Left", "Right"] as const) {
    regions[`palm${Side}` as AutoMovieHumanoidRegion] = {
      ...sockets[`palm${Side}` as AutoMovieHumanoidSocket],
    };
    regions[`sole${Side}` as AutoMovieHumanoidRegion] = {
      ...sockets[`sole${Side}` as AutoMovieHumanoidSocket],
    };
    regions[`heel${Side}` as AutoMovieHumanoidRegion] = {
      ...sockets[`heel${Side}` as AutoMovieHumanoidSocket],
    };
  }
  Object.assign(
    regions,
    humanoidDigitSurfaces({ at, local, surface }, profile),
  );
  const thorax = bounds("chest");
  sockets.back = local(
    "chest",
    { x: 0, y: (thorax.min.y + thorax.max.y) / 2, z: thorax.min.z },
    { x: 0, y: 0, z: -1 },
    { x: 0, y: 1, z: 0 },
  );
  // Each region's extent about its point.
  const radii: Record<AutoMovieHumanoidRegion, number> =
    humanoidSurfaceExtents(regions, at, bounds);
  for (const name of Object.keys(regions) as AutoMovieHumanoidRegion[])
    regions[name] = { ...regions[name], radius: radii[name] };
  // The stock profile names its visible heel hull from the subtalar module.
  // These feet admit independent dimensions. Use their own sites when the
  // difference exceeds surface rounding, and retain exact mirrors otherwise.
  const leftFootSites: readonly AutoMovieHumanoidSocket[] = [
    "heelLeft",
    "ballLeft",
    "toeLeft",
    "soleLeft",
    "instepLeft",
  ];
  const stockFoot: boolean = profile.segments.some(
    (segment: IHumanoidSurfaceSegment): boolean =>
      segment.bone === "leftFoot" &&
      segment.shapes.some(
        (shape: IAutoMoviePhysicalShape): boolean =>
          shape.kind === "hull" &&
          (shape.id === "leftSubtalar" ||
            shape.id.startsWith("leftSubtalar.")),
      ),
  );
  const sidedFeet: boolean =
    stockFoot &&
    leftFootSites.some((name: AutoMovieHumanoidSocket): boolean => {
      const left: IAutoMovieVector3 = sockets[name].point;
      const twin: AutoMovieHumanoidSocket = name.replace(
        /Left$/,
        "Right",
      ) as AutoMovieHumanoidSocket;
      const right: IAutoMovieVector3 = sockets[twin].point;
      return (
        Math.hypot(left.x + right.x, left.y - right.y, left.z - right.z) >
        SURFACE_BOUNDARY
      );
    });
  for (const name of Object.keys(regions) as AutoMovieHumanoidRegion[]) {
    if (sidedFeet && (name === "heelLeft" || name === "soleLeft")) continue;
    const right: AutoMovieHumanoidRegion | undefined =
      resolveHumanoidSurfaceTwin(name);
    if (right !== undefined)
      regions[name] =
        resolveHumanoidSurfaceMirrored(
          regions[right],
        );
  }
  for (const name of Object.keys(sockets) as AutoMovieHumanoidSocket[])
    if (
      name.endsWith("Left") &&
      (!sidedFeet || !leftFootSites.includes(name))
    )
      sockets[name] =
        resolveHumanoidSurfaceMirrored(
          sockets[name.replace(/Left$/, "Right") as AutoMovieHumanoidSocket],
        );
  // A median frame is its own mirror image, so its lateral components are
  // nought to the bit: a left act mirrored to the right reads the very
  // frame a right act does, whatever the rounding of the rays.
  for (const name of Object.keys(regions) as AutoMovieHumanoidRegion[])
    if (resolveHumanoidSurfaceMedian(name))
      regions[name] =
        resolveHumanoidSurfaceCentred(
          regions[name],
        );
  for (const name of Object.keys(sockets) as AutoMovieHumanoidSocket[])
    if (!name.endsWith("Left") && !name.endsWith("Right"))
      sockets[name] =
        resolveHumanoidSurfaceCentred(
          sockets[name],
        );
  return { regions, sockets };
}
