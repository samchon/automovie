import {
  AutoMovieGeometryConvexHullOperations,
  AutoMovieGeometryPhysicalShapeOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanoidSurfaceRegion } from "../humanoid-rom/IHumanoidSurfaceRegion";
import { prepareHumanoidNeutralBounds } from "../kinematics/rest-geometry/prepareHumanoidNeutralBounds";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { HUMANOID_SKIN_GIVE } from "./HUMANOID_SKIN_GIVE";
import type { IHumanoidSurfaceFrame } from "./IHumanoidSurfaceFrame";
import type { IHumanoidSurfaceProfile } from "./IHumanoidSurfaceProfile";
import type { IHumanoidSurfaceRayNormal } from "./IHumanoidSurfaceRayNormal";
import type { IHumanoidSurfaceRayTools } from "./IHumanoidSurfaceRayTools";
import type { IHumanoidSurfaceRayTrace } from "./IHumanoidSurfaceRayTrace";
import type { IHumanoidSurfaceSegment } from "./IHumanoidSurfaceSegment";
import type { IHumanoidSurfaceShapeReading } from "./IHumanoidSurfaceShapeReading";
import { SURFACE_BOUNDARY } from "./SURFACE_BOUNDARY";
import { humanSurfaceStation } from "./humanSurfaceStation";
import { prepareHumanoidSurfaceRayExit } from "./prepareHumanoidSurfaceRayExit";

const buildPhysicalHullFaces = AutoMovieGeometryConvexHullOperations.buildPhysicalHullFaces;
const preparePhysicalShapeNormal = AutoMovieGeometryPhysicalShapeOperations.preparePhysicalShapeNormal;
const inverseQuaternion = AutoMovieGeometryQuaternion.inverse;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const add = AutoMovieGeometryVector3.add;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/** @param rest Place of each link in the T-pose, in the world of the solids. */
export function prepareHumanoidSurfaceRayTools(
  rest: ReadonlyMap<string, IAutoMovieRigidTransform>,
  profile: IHumanoidSurfaceProfile,
  onNeighborTie?: () => void,
): IHumanoidSurfaceRayTools {
  // Each segment's bounds, by its place in the profile.
  const measured: readonly IAutoMoviePhysicalShapeBounds.IResult[] =
    prepareHumanoidNeutralBounds(profile);
  // Each bone's first segment, by the bone's name. Shape ray readers are
  // initialized lazily on first ray trace of that bone. Prepare each
  // collider separately. A tolerated graze can beat a different solid's
  // forward exit. Equal distances retain the first collider's normal reader.
  const segments: Map<string, ILazySegmentReading> = new Map();
  for (const [place, part] of profile.segments.entries()) {
    if (segments.has(part.bone)) continue;
    segments.set(part.bone, {
      segment: part,
      bounds: measured[place]!,
      shapes: undefined,
    });
  }
  // Only misses and proofs of bilateral reuse need the adjacency table.
  let adjacent: Map<string, string[]> | undefined;
  function neighbors(bone: string): readonly string[] {
    if (!adjacent) {
      adjacent = new Map();
      for (const name of segments.keys()) {
        const parent = HUMAN_JOINT_TABLE.get(name)?.parent;
        adjacent.set(name, parent && segments.has(parent) ? [parent] : []);
      }
      for (const [name, { parent }] of HUMAN_JOINT_TABLE)
        if (parent && segments.has(name)) adjacent.get(parent)?.push(name);
    }
    return adjacent.get(bone) ?? [];
  }
  function at(bone: string): IAutoMovieRigidTransform {
    const r: IAutoMovieRigidTransform | undefined = rest.get(bone);
    if (r === undefined) throw new Error(`Surfaces need the rig bone ${bone}`);
    return r;
  }
  function segment(bone: string): ILazySegmentReading {
    const s: ILazySegmentReading | undefined = segments.get(bone);
    if (s === undefined)
      throw new Error(`Surfaces need the profile segment ${bone}`);
    return s;
  }
  function segmentShapes(
    entry: ILazySegmentReading,
  ): IHumanoidSurfaceShapeReading[] {
    if (entry.shapes !== undefined) return entry.shapes;
    const part: IHumanoidSurfaceSegment = entry.segment;
    const built: IHumanoidSurfaceShapeReading[] = part.shapes.map(
      (shape: IAutoMoviePhysicalShape): IHumanoidSurfaceShapeReading => {
        const hull: IAutoMoviePhysicalHullFaces.IHull | undefined = shape.kind === "hull"
          ? (shape.hull ?? buildPhysicalHullFaces(shape.points, false))
          : undefined;
        // The normal turns across an edge over half of what pressed skin gives.
        let boundNormal: IHumanoidSurfaceRayNormal | undefined;
        return {
          shape,
          exit: prepareHumanoidSurfaceRayExit(part.neutral, shape, hull),
          normal: (
            point: IAutoMovieVector3,
            fallback: IAutoMovieVector3,
          ): IAutoMovieVector3 => {
            boundNormal ??= preparePhysicalShapeNormal(
              shape,
              hull,
              HUMANOID_SKIN_GIVE / 2,
            )(part.neutral);
            return boundNormal(point, fallback);
          },
        };
      },
    );
    entry.shapes = built;
    return built;
  }
  function bounds(bone: string): IAutoMoviePhysicalShapeBounds.IResult {
    const known: IAutoMoviePhysicalShapeBounds.IResult = segment(bone).bounds;
    return { min: { ...known.min }, max: { ...known.max } };
  }
  function local(
    bone: string,
    world: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): IHumanoidSurfaceFrame {
    const r: IAutoMovieRigidTransform = at(bone);
    const inverse: IAutoMovieQuaternion = inverseQuaternion(r.rotation);
    return {
      bone,
      point: rotateVector(inverse, subtract(world, r.position)),
      normal: rotateVector(inverse, normalize(direction)),
    };
  }
  // The body's stature: the top of its colliders at rest above the floor at zero.
  let stature: number = -Infinity;
  for (const known of measured) stature = Math.max(stature, known.max.y);
  function station(
    s: IHumanoidSurfaceRegion.IOrigin,
  ): IAutoMovieVector3 {
    if (s.type === "station" && s.toward === "centre") {
      const b: IAutoMoviePhysicalShapeBounds.IResult = bounds(s.bone);
      const middle: IAutoMovieVector3 = add(b.min, b.max);
      middle.x *= 0.5;
      middle.y *= 0.5;
      middle.z *= 0.5;
      return middle;
    }
    const section = s.type === "station" && s.frontTangent
      ? s.frontTangent === "end"
        ? segments.get(s.toward)?.bounds
        : segment(s.bone).bounds
      : undefined;
    return humanSurfaceStation(
      s,
      at(s.bone).position,
      at(s.toward).position,
      s.type === "level" ? s.level * stature : undefined,
      section && { rear: section.min.z, front: section.max.z },
    );
  }
  /**
   * Every entry tests all original colliders and the same miss gate.
   * When a ray origin falls just outside its own segment's collider bounds
   * (for example, an anatomical stature level spanning the seam between
   * neighbouring trunk colliders), fall back to the direct skeletal parent or
   * child segments from `HUMAN_JOINT_TABLE` so the surface hit stays on the
   * true anatomical body without hardcoding bone names.
   */
  function trace(
    bone: string,
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): IHumanoidSurfaceRayTrace {
    const d: IAutoMovieVector3 = normalize(direction);
    const primary: ILazySegmentReading = segment(bone);
    let far: number = -Infinity;
    let left: IHumanoidSurfaceShapeReading | undefined;
    for (const reading of segmentShapes(primary)) {
      const along: number = reading.exit(origin, d);
      if (along >= -SURFACE_BOUNDARY && along > far) {
        far = along;
        left = reading;
      }
    }
    if (left === undefined && primary.segment.shapes.length > 0) {
      let winner: string | undefined;
      let tied: boolean = false;
      for (const neighbor of neighbors(bone)) {
        const entry: ILazySegmentReading = segments.get(neighbor)!;
        if (entry.segment.shapes.length === 0) continue;
        const b: IAutoMoviePhysicalShapeBounds.IResult = entry.bounds;
        if (
          origin.x < b.min.x - HUMANOID_SKIN_GIVE || origin.x > b.max.x + HUMANOID_SKIN_GIVE ||
          origin.y < b.min.y - HUMANOID_SKIN_GIVE || origin.y > b.max.y + HUMANOID_SKIN_GIVE ||
          origin.z < b.min.z - HUMANOID_SKIN_GIVE || origin.z > b.max.z + HUMANOID_SKIN_GIVE
        ) continue;
        for (const reading of segmentShapes(entry)) {
          const along: number = reading.exit(origin, d);
          if (along >= -SURFACE_BOUNDARY && along > far) {
            far = along;
            left = reading;
            winner = neighbor;
            tied = false;
          } else if (winner !== undefined && winner !== neighbor && along === far) {
            tied = true;
          }
        }
      }
      if (tied) onNeighborTie?.();
    }
    if (far <= -Infinity || left === undefined)
      throw new Error(`A surface ray from ${bone} misses its colliders`);
    const point: IAutoMovieVector3 = scale(d, far);
    point.x = origin.x + point.x;
    point.y = origin.y + point.y;
    point.z = origin.z + point.z;
    return { point, direction: d, left };
  }
  function surface(
    bone: string,
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): IHumanoidSurfaceRayTools.ISurfacePoint {
    const hit: IHumanoidSurfaceRayTrace = trace(bone, origin, direction);
    return {
      point: hit.point,
      normal: hit.left.normal(hit.point, hit.direction),
    };
  }
  function exit(
    bone: string,
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return trace(bone, origin, direction).point;
  }
  return { at, bounds, local, station, neighbors, exit, surface };
}

interface ILazySegmentReading {
  readonly segment: IHumanoidSurfaceSegment;
  readonly bounds: IAutoMoviePhysicalShapeBounds.IResult;
  shapes: IHumanoidSurfaceShapeReading[] | undefined;
}
