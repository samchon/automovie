import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_SURFACE_REGION_LIST } from "../humanoid-rom/HUMAN_SURFACE_REGION_LIST";
import { HUMAN_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMAN_SURFACE_REGION_TABLE";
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

/** Tolerance for sagittal mirror equality of rest transforms and collider shapes, metres / radians. */
const MIRROR_TOL: number = 1e-6;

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
  const tools: IHumanoidSurfaceRayTools =
    prepareHumanoidSurfaceRayTools(rest, profile);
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
        mirrored.has(bone) &&
        (toward === "centre" || mirrored.has(toward)) &&
        mirroredNeighbors(bone, mirrored, segmentBones) &&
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
      if (
        Side === "Right" &&
        regions.palmLeft !== undefined &&
        mirrored.has("rightHand") &&
        mirrored.has("rightMiddleProximal") &&
        mirroredNeighbors("rightHand", mirrored, segmentBones)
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
      }
    } catch (error) {
      if (!missing) throw error;
      missing(`sole${Side}`, error);
      missing(`heel${Side}`, error);
    }
  }
  Object.assign(
    regions,
    humanoidDigitSurfaces({ at, local, surface }, profile, missing, mirrored),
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

function isXMirrorVec(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return (
    Math.abs(a.x + b.x) <= MIRROR_TOL &&
    Math.abs(a.y - b.y) <= MIRROR_TOL &&
    Math.abs(a.z - b.z) <= MIRROR_TOL
  );
}

function isXMirrorQuat(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): boolean {
  const direct: boolean =
    Math.abs(a.x - b.x) <= MIRROR_TOL &&
    Math.abs(-a.y - b.y) <= MIRROR_TOL &&
    Math.abs(-a.z - b.z) <= MIRROR_TOL &&
    Math.abs(a.w - b.w) <= MIRROR_TOL;
  if (direct) return true;
  return (
    Math.abs(-a.x - b.x) <= MIRROR_TOL &&
    Math.abs(a.y - b.y) <= MIRROR_TOL &&
    Math.abs(a.z - b.z) <= MIRROR_TOL &&
    Math.abs(-a.w - b.w) <= MIRROR_TOL
  );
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
      return Math.abs(a.radius - (b as typeof a).radius) <= MIRROR_TOL;
    case "capsule": {
      const other = b as typeof a;
      return (
        Math.abs(a.radius - other.radius) <= MIRROR_TOL &&
        Math.abs(a.halfLength - other.halfLength) <= MIRROR_TOL
      );
    }
    case "box": {
      const other = b as typeof a;
      return (
        Math.abs(a.halfExtents.x - other.halfExtents.x) <= MIRROR_TOL &&
        Math.abs(a.halfExtents.y - other.halfExtents.y) <= MIRROR_TOL &&
        Math.abs(a.halfExtents.z - other.halfExtents.z) <= MIRROR_TOL
      );
    }
    case "hull": {
      const other = b as typeof a;
      if (a.points.length !== other.points.length) return false;
      const cmp = (p: IAutoMovieVector3, q: IAutoMovieVector3): number =>
        p.x - q.x || p.y - q.y || p.z - q.z;
      const leftPts: IAutoMovieVector3[] = a.points
        .map((p): IAutoMovieVector3 => ({ x: -p.x, y: p.y, z: p.z }))
        .sort(cmp);
      const rightPts: IAutoMovieVector3[] = [...other.points].sort(cmp);
      for (let i: number = 0; i < leftPts.length; ++i)
        if (
          Math.abs(leftPts[i]!.x - rightPts[i]!.x) > MIRROR_TOL ||
          Math.abs(leftPts[i]!.y - rightPts[i]!.y) > MIRROR_TOL ||
          Math.abs(leftPts[i]!.z - rightPts[i]!.z) > MIRROR_TOL
        )
          return false;
      return true;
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
    const twin: string = HUMAN_JOINT_TABLE.get(bone)?.mirror ?? bone;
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
    if (ok) mirrored.add(bone);
  }
  return mirrored;
}

function mirroredNeighbors(
  bone: string,
  mirrored: ReadonlySet<string>,
  segmentBones: ReadonlySet<string>,
): boolean {
  const record = HUMAN_JOINT_TABLE.get(bone);
  if (record?.parent && segmentBones.has(record.parent) && !mirrored.has(record.parent))
    return false;
  for (const [other, info] of HUMAN_JOINT_TABLE.entries())
    if (info.parent === bone && segmentBones.has(other) && !mirrored.has(other))
      return false;
  return true;
}
