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
  IAutoMoviePhysicalShapeHull,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaceRegions } from "../../typings/IAutoMovieHumanSurfaceRegions";
import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import { prepareHumanoidNeutralBounds } from "../kinematics/rest-geometry/prepareHumanoidNeutralBounds";
import type { IHumanoidSurfaceProfile } from "./IHumanoidSurfaceProfile";
import type { IHumanoidSurfaceRayNormal } from "./IHumanoidSurfaceRayNormal";
import type { IHumanoidSurfaceRayTools } from "./IHumanoidSurfaceRayTools";
import type { IHumanoidSurfaceRayTrace } from "./IHumanoidSurfaceRayTrace";
import type { IHumanoidSurfaceSegment } from "./IHumanoidSurfaceSegment";
import type { IHumanoidSurfaceShapeReading } from "./IHumanoidSurfaceShapeReading";
import { prepareHumanoidSurfaceRayExit } from "./prepareHumanoidSurfaceRayExit";

const buildPhysicalHullFaces = AutoMovieGeometryConvexHullOperations.buildPhysicalHullFaces;
const preparePhysicalShapeNormal = AutoMovieGeometryPhysicalShapeOperations.preparePhysicalShapeNormal;
const inverseQuaternion = AutoMovieGeometryQuaternion.inverse;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const add = AutoMovieGeometryVector3.add;
const normalize = AutoMovieGeometryVector3.normalize;
const prepareLerp = AutoMovieGeometryVector3.prepareLerp;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/** @param rest Place of each link in the T-pose, in the world of the solids. */
export function prepareHumanoidSurfaceRayTools(
  rest: ReadonlyMap<string, IAutoMovieRigidTransform>,
  profile: IHumanoidSurfaceProfile,
  neutral?: readonly IAutoMoviePhysicalShapeBounds.IResult[],
  callHulls?: Map<IAutoMoviePhysicalShapeHull, IAutoMoviePhysicalHullFaces.IHull>,
): IHumanoidSurfaceRayTools {
  // Each segment's bounds, by its place in the profile.
  const measured: readonly IAutoMoviePhysicalShapeBounds.IResult[] =
    neutral ?? prepareHumanoidNeutralBounds(profile);
  // Each bone's first segment, by the bone's name. Shape ray readers are
  // initialized lazily on first ray trace of that bone, sharing one face hull
  // between exit and lazy normal readers so un-traced bones never build hulls.
  const segments: Map<string, ILazySegmentReading> = new Map();
  for (const [place, part] of profile.segments.entries()) {
    if (segments.has(part.bone)) continue;
    segments.set(part.bone, {
      segment: part,
      bounds: measured[place]!,
      shapes: undefined,
    });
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
        let hull: IAutoMoviePhysicalHullFaces.IHull | undefined;
        if (shape.kind === "hull") {
          hull = shape.hull ?? callHulls?.get(shape);
          if (hull === undefined) {
            hull = buildPhysicalHullFaces(shape.points, false);
            callHulls?.set(shape, hull);
          }
        }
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
              SKIN_GIVE,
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
    forward?: IAutoMovieVector3,
  ): IAutoMovieHumanSurfaces.IFrame {
    const r: IAutoMovieRigidTransform = at(bone);
    const inverse: IAutoMovieQuaternion = inverseQuaternion(r.rotation);
    return {
      bone,
      point: rotateVector(
        inverse,
        subtract(world, r.position),
      ),
      normal: rotateVector(
        inverse,
        normalize(direction),
      ),
      ...(forward === undefined
        ? {}
        : {
            forward: rotateVector(
              inverse,
              normalize(forward),
            ),
          }),
    };
  }
  // The body's stature, the top of its colliders at rest above the floor
  // at zero, as `measureAutoMovieHumanoidBody` reads it; read by the first
  // station placed by a level.
  let stature: number = -Infinity;
  for (const known of measured) stature = Math.max(stature, known.max.y);
  function station(
    s: IAutoMovieHumanSurfaceRegions.IOrigin,
  ): IAutoMovieVector3 {
    if (s.type === "level") {
      const from: IAutoMovieVector3 = at(s.bone).position;
      const to: IAutoMovieVector3 = at(s.toward).position;
      const share: number = (s.level * stature - from.y) / (to.y - from.y);
      if (share < 0 || share > 1)
        throw new Error(
          `Surfaces place a level of ${s.level} of the stature on the segment from ${s.bone} to ${s.toward}, which spans ${from.y} to ${to.y} m`,
        );
      return prepareLerp(from, to)(share);
    }
    if (s.toward === "centre") {
      const b: IAutoMoviePhysicalShapeBounds.IResult = bounds(s.bone);
      const middle: IAutoMovieVector3 = add(b.min, b.max);
      middle.x *= 0.5;
      middle.y *= 0.5;
      middle.z *= 0.5;
      return middle;
    }
    return prepareLerp(
      at(s.bone).position,
      at(s.toward).position,
    )(s.share);
  }
  /**
   * Every entry tests all original colliders and the same miss gate.
   */
  function trace(
    bone: string,
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): IHumanoidSurfaceRayTrace {
    const d: IAutoMovieVector3 = normalize(direction);
    let far: number = -Infinity;
    let left: IHumanoidSurfaceShapeReading | undefined;
    for (const reading of segmentShapes(segment(bone))) {
      const along: number = reading.exit(origin, d);
      if (along > far) {
        far = along;
        left = reading;
      }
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
  return { at, bounds, local, station, exit, surface };
}

/**
 * Width over which a body's normal turns across an edge of its colliders, in
 * metres: half the 10 mm that a pressed skin gives.
 */
const SKIN_GIVE: number = 0.005;

interface ILazySegmentReading {
  readonly segment: IHumanoidSurfaceSegment;
  readonly bounds: IAutoMoviePhysicalShapeBounds.IResult;
  shapes: IHumanoidSurfaceShapeReading[] | undefined;
}
