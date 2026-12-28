import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_SURFACE_REGION_LIST } from "../humanoid-rom/HUMAN_SURFACE_REGION_LIST";
import { HUMAN_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMAN_SURFACE_REGION_TABLE";
import type { IHumanoidSurfaceRegion } from "../humanoid-rom/IHumanoidSurfaceRegion";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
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
 * @param observeTrace Optional callback invoked once per raycasted bone (for counted work tests).
 */
export function resolveHumanoidSurfaces(
  rest: ReadonlyMap<string, IAutoMovieRigidTransform>,
  profile: IHumanoidSurfaceProfile,
  missing?: (region: string, error: unknown) => void,
  observeTrace?: (bone: string) => void,
): Record<string, IHumanoidSurfaceFrame> {
  let tied: boolean = false;
  const tools: IHumanoidSurfaceRayTools =
    prepareHumanoidSurfaceRayTools(rest, profile, () => { tied = true; });
  const ties = new Set<string>();
  const { at, bounds, local, station }: IHumanoidSurfaceRayTools = tools;
  const exit: IHumanoidSurfaceRayTools["exit"] = observeTrace === undefined
    ? tools.exit
    : (bone, origin, direction) => {
        observeTrace(bone);
        return tools.exit(bone, origin, direction);
      };
  const surface: IHumanoidSurfaceRayTools["surface"] = observeTrace === undefined
    ? tools.surface
    : (bone, origin, direction) => {
        observeTrace(bone);
        return tools.surface(bone, origin, direction);
      };
  const segmentBones: ReadonlySet<string> = new Set(
    profile.segments.map((x: IHumanoidSurfaceSegment): string => x.bone),
  );
  const mirrored: ReadonlySet<string> = findMirroredBones(rest, profile);
  // Reflection can exchange two children of a median bone. If both win
  // at the same distance, their order decides the normal. Trace that twin
  // independently. Sided bones must have corresponding neighbours in order.
  const paired = new Map<string, boolean>();
  function pairedRay(bone: string): boolean {
    if (!mirrored.has(bone)) return false;
    const known = paired.get(bone);
    if (known !== undefined) return known;
    const twin = opposite(bone);
    const a = tools.neighbors(bone);
    const b = tools.neighbors(twin);
    const ok = a.length === b.length && a.every((name, i) =>
      mirrored.has(name) && (bone === twin ? b.includes(opposite(name)) : opposite(name) === b[i]));
    paired.set(bone, ok);
    paired.set(twin, ok);
    return ok;
  }
  const regions: Record<string, IHumanoidSurfaceFrame> = {};

  // Build bidirectional twin map so whichever side appears second in natural order
  // mirrors the already-traced first side without repeating raycasts or hull builds.
  const twinOf: Map<string, string> = new Map();
  for (const { region } of HUMAN_SURFACE_REGION_LIST) {
    const rightName: string | undefined = resolveHumanoidSurfaceTwin(region);
    if (rightName !== undefined) {
      twinOf.set(region, rightName);
      twinOf.set(rightName, region);
    }
  }
  for (const { region, definition } of HUMAN_SURFACE_REGION_LIST) {
    const { bone } = definition.station;
    const otherName: string | undefined = twinOf.get(region);
    if (otherName !== undefined && regions[otherName] !== undefined) {
      const otherDef = HUMAN_SURFACE_REGION_TABLE[otherName];
      const toward: string = definition.station.toward;
      if (
        otherDef !== undefined &&
        !ties.has(otherName) &&
        pairedRay(bone) &&
        sameStation(definition.station, otherDef.station) &&
        (definition.beside === undefined ? otherDef.beside === undefined :
          otherDef.beside !== undefined && definition.beside.share === otherDef.beside.share &&
          isXMirrorVec(definition.beside.toward, otherDef.beside.toward)) &&
        (toward === "centre" || mirrored.has(toward)) &&
        isXMirrorVec(definition.direction, otherDef.direction)
      ) {
        regions[region] = resolveHumanoidSurfaceMirrored(regions[otherName]!);
        continue;
      }
    }
    try {
      const ray = regionSurfaceRay(
        definition,
        station(definition.station),
        (o, d) => exit(bone, o, d),
      );
      tied = false;
      const hit: IHumanoidSurfaceRayTools.ISurfacePoint = surface(
        bone,
        ray.origin,
        ray.direction,
      );
      if (tied) ties.add(region);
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
      if (
        Side === "Right" &&
        regions.palmLeft !== undefined &&
        pairedRay("rightHand") &&
        mirrored.has("rightMiddleProximal")
      ) {
        regions.palmRight = resolveHumanoidSurfaceMirrored(regions.palmLeft);
      } else {
        const middle: IAutoMovieVector3 = prepareLerp(
          at(bone("Hand")).position,
          at(bone("MiddleProximal")).position,
        )(0.5);
        regions[`palm${Side}`] =
          local(bone("Hand"), exit(bone("Hand"), middle, down), down);
      }
    } catch (error) {
      if (!missing) throw error;
      missing(`palm${Side}`, error);
    }
    try {
      if (
        Side === "Right" &&
        regions.soleLeft !== undefined &&
        regions.heelLeft !== undefined &&
        mirrored.has("rightFoot") &&
        (!segmentBones.has("leftToes") && !segmentBones.has("rightToes") ||
          mirrored.has("rightToes"))
      ) {
        regions.soleRight = resolveHumanoidSurfaceMirrored(regions.soleLeft);
        regions.heelRight = resolveHumanoidSurfaceMirrored(regions.heelLeft);
      } else {
        const foot = bounds(bone("Foot"));
        const front = segmentBones.has(bone("Toes"))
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
      }
    } catch (error) {
      if (!missing) throw error;
      missing(`sole${Side}`, error);
      missing(`heel${Side}`, error);
    }
  }
  Object.assign(
    regions,
    humanoidDigitSurfaces({ at, local, surface }, profile, missing, mirrored, pairedRay),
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

function opposite(bone: string): string {
  return HUMAN_JOINT_TABLE.get(bone)?.mirror ?? bone;
}

function sameStation(a: IHumanoidSurfaceRegion.IOrigin, b: IHumanoidSurfaceRegion.IOrigin): boolean {
  if (opposite(a.bone) !== b.bone || opposite(a.toward) !== b.toward) return false;
  return a.type === "station"
    ? b.type === "station" && a.share === b.share && a.frontTangent === b.frontTangent
    : b.type === "level" && a.level === b.level && a.localShare === b.localShare;
}

function isXMirrorVec(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a.x === -b.x && a.y === b.y && a.z === b.z;
}

function isXMirrorQuat(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): boolean {
  // Both signs of a quaternion describe the same rotation.
  return (a.x === b.x && a.y === -b.y && a.z === -b.z && a.w === b.w) ||
    (a.x === -b.x && a.y === b.y && a.z === b.z && a.w === -b.w);
}

function isXMirrorTransform(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): boolean {
  return isXMirrorVec(a.position, b.position) && isXMirrorQuat(a.rotation, b.rotation);
}

function isXMirrorShape(
  a: IAutoMoviePhysicalShape,
  b: IAutoMoviePhysicalShape,
): boolean {
  if (a.kind !== b.kind || !isXMirrorTransform(a.transform, b.transform))
    return false;
  switch (a.kind) {
    case "sphere":
      return a.radius === (b as typeof a).radius;
    case "capsule": {
      const other = b as typeof a;
      return (
        a.radius === other.radius &&
        a.halfLength === other.halfLength
      );
    }
    case "box": {
      const other = b as typeof a;
      return (
        a.halfExtents.x === other.halfExtents.x &&
        a.halfExtents.y === other.halfExtents.y &&
        a.halfExtents.z === other.halfExtents.z
      );
    }
    case "hull": {
      const other = b as typeof a;
      if (a.points.length !== other.points.length) return false;
      // The signed offsets and the order of the normal sum both matter
      // when a profile supplies its supporting planes.
      const first = a.hull?.faces;
      const second = other.hull?.faces;
      if (first || second) {
        if (!first || !second || first.length !== second.length) return false;
        for (let i: number = 0; i < first.length; ++i)
          if (first[i]!.offset !== second[i]!.offset ||
            !isXMirrorVec(first[i]!.normal, second[i]!.normal)) return false;
      }
      const counts = new Map<string, number>();
      for (const { x, y, z } of a.points) {
        const key = `${-x},${y},${z}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      for (const { x, y, z } of other.points) {
        const key = `${x},${y},${z}`;
        const count = counts.get(key);
        if (count === undefined) return false;
        if (count === 1) counts.delete(key);
        else counts.set(key, count - 1);
      }
      return !counts.size;
    }
  }
}

function findMirroredBones(
  rest: ReadonlyMap<string, IAutoMovieRigidTransform>,
  profile: IHumanoidSurfaceProfile,
): ReadonlySet<string> {
  const byBone: Map<string, IHumanoidSurfaceSegment> = new Map();
  for (const segment of profile.segments)
    if (!byBone.has(segment.bone)) byBone.set(segment.bone, segment);
  const mirrored: Set<string> = new Set();
  for (const [bone, segment] of byBone.entries()) {
    const twin: string = opposite(bone);
    if (bone > twin) continue;
    const otherSegment = byBone.get(twin);
    const restA = rest.get(bone);
    const restB = rest.get(twin);
    if (!otherSegment || !restA || !restB) continue;
    if (
      !isXMirrorTransform(restA, restB) ||
      !isXMirrorTransform(segment.neutral, otherSegment.neutral) ||
      segment.shapes.length !== otherSegment.shapes.length
    )
      continue;
    let ok: boolean = true;
    for (let i: number = 0; i < segment.shapes.length; ++i) {
      if (!isXMirrorShape(segment.shapes[i]!, otherSegment.shapes[i]!)) {
        ok = false;
        break;
      }
    }
    if (ok) {
      mirrored.add(bone);
      mirrored.add(twin);
    }
  }
  return mirrored;
}
