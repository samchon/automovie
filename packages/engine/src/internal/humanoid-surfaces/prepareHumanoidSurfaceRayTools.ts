import type { AutoMovieHumanoidBone, IAutoMovieHumanoidSurfaceRays, IAutoMovieHumanoidSurfaceRegions, IAutoMovieHumanoidSurfaces, IAutoMoviePhysicalProfile, IAutoMoviePhysicalShape, IAutoMoviePhysicalShapeBounds, IAutoMovieQuaternion, IAutoMovieResolvedBone, IAutoMovieResolvedBones, IAutoMovieSkeleton, IAutoMovieVector3 } from "@automovie/interface";
import { indexResolvedBones } from "../kinematics/indexResolvedBones";
import { prepareHumanoidNeutralBounds } from "../kinematics/rest-geometry/prepareHumanoidNeutralBounds";
import { preparePhysicalShapeNormal } from "../physical-shape/normal/preparePhysicalShapeNormal";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";
import { inverse as inverseQuaternion, rotateVector } from "../rotation/quaternion";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import { add, normalize, prepareLerp, scale, subtract } from "../vectors/vector3";
import type { IHumanoidSurfaceRayBounds } from "./IHumanoidSurfaceRayBounds";
import type { IHumanoidSurfaceRayTools } from "./IHumanoidSurfaceRayTools";
import type { IHumanoidSurfaceRayTrace } from "./IHumanoidSurfaceRayTrace";
import type { IHumanoidSurfaceSegmentReading } from "./IHumanoidSurfaceSegmentReading";
import type { IHumanoidSurfaceShapeReading } from "./IHumanoidSurfaceShapeReading";
import { prepareHumanoidSurfaceRayExit } from "./prepareHumanoidSurfaceRayExit";
import type { IHumanoidNeutralBounds } from "../humanoid-body-measure/IHumanoidNeutralBounds";

export function prepareHumanoidSurfaceRayTools(
  skeleton: IAutoMovieSkeleton,
  profile: IAutoMoviePhysicalProfile,
  neutral?: readonly IHumanoidNeutralBounds[],
): IHumanoidSurfaceRayTools {
  // Each segment's bounds, by its place in the profile.
  const measured: readonly IHumanoidNeutralBounds[] =
    neutral ?? prepareHumanoidNeutralBounds(profile);
  // Each bone's first segment, at the bone's index.
  const segments: (IHumanoidSurfaceSegmentReading | undefined)[] = [];
  for (const [place, part] of profile.segments.entries()) {
    const index: number =
      BONE_INDEX[part.bone as AutoMovieHumanoidBone];
    if (segments[index] !== undefined) continue;
    segments[index] = {
      segment: part,
      bounds: measured[place]!,
      shapes: part.shapes.map(
        (shape: IAutoMoviePhysicalShape): IHumanoidSurfaceShapeReading => ({
          shape,
          exit: prepareHumanoidSurfaceRayExit(part.neutral, shape),
          normal: preparePhysicalShapeNormal(shape)(part.neutral),
        }),
      ),
    };
  }
  const rest: IAutoMovieResolvedBones = indexResolvedBones(
    prepareResolvePose(skeleton)({
      skeleton: skeleton.id,
      root: null,
      joints: [],
    }),
  );
  function at(bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone {
    const r: IAutoMovieResolvedBone | undefined =
      rest[BONE_INDEX[bone]];
    if (r === undefined)
      throw new Error(`Surfaces need the rig bone ${bone}`);
    return r;
  }
  function segment(bone: AutoMovieHumanoidBone): IHumanoidSurfaceSegmentReading {
    const s: IHumanoidSurfaceSegmentReading | undefined =
      segments[BONE_INDEX[bone]];
    if (s === undefined)
      throw new Error(`Surfaces need the profile segment ${bone}`);
    return s;
  }
  function bounds(bone: AutoMovieHumanoidBone): IHumanoidSurfaceRayBounds {
    const known: IAutoMoviePhysicalShapeBounds.IResult = segment(bone).bounds;
    return { min: { ...known.min }, max: { ...known.max } };
  }
  function local(
    bone: AutoMovieHumanoidBone,
    world: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    forward?: IAutoMovieVector3,
  ): IAutoMovieHumanoidSurfaces.IFrame {
    const r: IAutoMovieResolvedBone = at(bone);
    const inverse: IAutoMovieQuaternion = inverseQuaternion(
      r.worldRotation,
    );
    return {
      bone,
      point: rotateVector(
        inverse,
        subtract(world, r.worldPosition),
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
    s: IAutoMovieHumanoidSurfaceRegions.IOrigin,
  ): IAutoMovieVector3 {
    if (s.type === "level") {
      const from: IAutoMovieVector3 = at(s.bone).worldPosition;
      const to: IAutoMovieVector3 = at(s.toward).worldPosition;
      const share: number = (s.level * stature - from.y) / (to.y - from.y);
      if (share < 0 || share > 1)
        throw new Error(
          `Surfaces place a level of ${s.level} of the stature on the segment from ${s.bone} to ${s.toward}, which spans ${from.y} to ${to.y} m`,
        );
      return prepareLerp(from, to)(share);
    }
    if (s.toward === "centre") {
      const b: IHumanoidSurfaceRayBounds = bounds(s.bone);
      const middle: IAutoMovieVector3 = add(
        b.min,
        b.max,
      );
      middle.x *= 0.5;
      middle.y *= 0.5;
      middle.z *= 0.5;
      return middle;
    }
    return prepareLerp(
      at(s.bone).worldPosition,
      at(s.toward).worldPosition,
    )(s.share);
  }
  /**
   * Every entry tests all original colliders and the same miss gate.
   */
  function trace(
    bone: AutoMovieHumanoidBone,
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): IHumanoidSurfaceRayTrace {
    const d: IAutoMovieVector3 = normalize(direction);
    let far: number = -Infinity;
    let left: IHumanoidSurfaceShapeReading | undefined;
    for (const reading of segment(bone).shapes) {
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
    bone: AutoMovieHumanoidBone,
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): IAutoMovieHumanoidSurfaceRays.ISurfacePoint {
    const hit: IHumanoidSurfaceRayTrace = trace(bone, origin, direction);
    return {
      point: hit.point,
      normal: hit.left.normal(hit.point, hit.direction),
    };
  }
  function exit(
    bone: AutoMovieHumanoidBone,
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return trace(bone, origin, direction).point;
  }
  return { at, bounds, local, station, exit, surface };
}
