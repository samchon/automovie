import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaceRays,
  IAutoMovieHumanoidSurfaceRegions,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineBoneIndex } from "./AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "./AutoMovieEngineKinematics";
import { AutoMovieHumanoidNeutralBounds } from "./internal/AutoMovieHumanoidNeutralBounds";
import { indexResolvedBones } from "./internal/indexResolvedBones";
import { AutoMovieEnginePhysics } from "../physics/AutoMovieEnginePhysics";

/**
 * The rest-pose readers a humanoid's surfaces are resolved with
 * (`resolveAutoMovieHumanoidSurfaces`): its bones, segments, collider bounds,
 * bone-local frames, stations, and the exits of rays from them through the
 * colliders with the colliders' outward normal there.
 */
export namespace AutoMovieEngineHumanoidSurfaceRays {
  /**
   * Prepare rest-pose readers for one unchanged body's surface resolution: bones,
   * segments, bounds, bone-local frames, stations and actual ray exits. Release
   * this bundle after the resolution, and create another after any rig/profile
   * edit. Returned bounds own their vectors independently.
   */
  export function prepareTools(
    skeleton: IAutoMovieSkeleton,
    profile: IAutoMoviePhysicalProfile,
    neutral?: readonly AutoMovieEngineKinematics.IHumanoidNeutralBounds[],
  ): ITools {
    // Each segment's bounds, by its place in the profile.
    const measured: readonly AutoMovieEngineKinematics.IHumanoidNeutralBounds[] =
      neutral ?? AutoMovieHumanoidNeutralBounds.prepare(profile);
    // Each bone's first segment, at the bone's index.
    const segments: (ISegmentReading | undefined)[] = [];
    for (const [place, part] of profile.segments.entries()) {
      const index: number =
        AutoMovieEngineBoneIndex[part.bone as AutoMovieHumanoidBone];
      if (segments[index] !== undefined) continue;
      segments[index] = {
        segment: part,
        bounds: measured[place]!,
        shapes: part.shapes.map(
          (shape: IAutoMoviePhysicalShape): IShapeReading => ({
            shape,
            exit: prepareExit(part.neutral, shape),
            normal: AutoMovieEnginePhysics.physicalShapeNormalPrepare(
              part.neutral,
              shape,
            ),
          }),
        ),
      };
    }
    const rest: IAutoMovieResolvedBones = indexResolvedBones(
      AutoMovieEngineKinematics.prepareResolvePose(skeleton)({
        skeleton: skeleton.id,
        root: null,
        joints: [],
      }),
    );
    function at(bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone {
      const r: IAutoMovieResolvedBone | undefined =
        rest[AutoMovieEngineBoneIndex[bone]];
      if (r === undefined)
        throw new Error(`Surfaces need the rig bone ${bone}`);
      return r;
    }
    function segment(bone: AutoMovieHumanoidBone): ISegmentReading {
      const s: ISegmentReading | undefined =
        segments[AutoMovieEngineBoneIndex[bone]];
      if (s === undefined)
        throw new Error(`Surfaces need the profile segment ${bone}`);
      return s;
    }
    function bounds(bone: AutoMovieHumanoidBone): IBounds {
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
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        r.worldRotation,
      );
      return {
        bone,
        point: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(world, r.worldPosition),
        ),
        normal: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.normalize(direction),
        ),
        ...(forward === undefined
          ? {}
          : {
              forward: AutoMovieEngineQuaternion.rotateVector(
                inverse,
                AutoMovieEngineVector3.normalize(forward),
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
        return AutoMovieEngineVector3.prepareLerp(from, to)(share);
      }
      if (s.toward === "centre") {
        const b: IBounds = bounds(s.bone);
        const middle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          b.min,
          b.max,
        );
        middle.x *= 0.5;
        middle.y *= 0.5;
        middle.z *= 0.5;
        return middle;
      }
      return AutoMovieEngineVector3.prepareLerp(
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
    ): ITrace {
      const d: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(direction);
      let far: number = -Infinity;
      let left: IShapeReading | undefined;
      for (const reading of segment(bone).shapes) {
        const along: number = reading.exit(origin, d);
        if (along > far) {
          far = along;
          left = reading;
        }
      }
      if (far <= -Infinity || left === undefined)
        throw new Error(`A surface ray from ${bone} misses its colliders`);
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.scale(d, far);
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
      const hit: ITrace = trace(bone, origin, direction);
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

  /**
   * The distance along a ray from inside a rest collider to its surface.
   *
   * @param origin The ray's origin, world metres.
   * @param direction The ray's unit direction, world.
   * @returns The exit distance, metres.
   */
  export type IExit = (
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ) => number;

  /**
   * The collider's outward surface normal at a surface point.
   *
   * @param point The surface point, world metres.
   * @param fallback The normal to return where the surface has none.
   * @returns The unit normal, world.
   */
  export type INormal = (
    point: IAutoMovieVector3,
    fallback: IAutoMovieVector3,
  ) => IAutoMovieVector3;

  /**
   * A rest collider shares fixed exit/normal metadata, never a ray or surface
   * answer.
   */
  export interface IShapeReading {
    /**
     * Original admitted collider, borrowed only with its unchanged segment.
     */
    shape: IAutoMoviePhysicalShape;

    /**
     * Actual origin/direction intersection through the collider.
     */
    exit: IExit;

    /**
     * The collider's surface normal reader.
     */
    normal: INormal;
  }

  /** A bone's first profile segment with its rest readings. */
  export interface ISegmentReading {
    /** The segment, borrowed from the unchanged profile. */
    segment: IAutoMoviePhysicalSegment;

    /** Its neutral world-axis bounds. */
    bounds: IAutoMoviePhysicalShapeBounds.IResult;

    /** Its colliders' readers, in shape order. */
    shapes: IShapeReading[];
  }

  /** The six actual rest observations consumed by anatomical surface owners. */
  export interface ITools {
    /** Current reader-owned resolved rest bone; missing bones throw. */
    at: (bone: AutoMovieHumanoidBone) => IAutoMovieResolvedBone;

    /** Fresh vectors for the segment's exact neutral world-axis bounds. */
    bounds: (bone: AutoMovieHumanoidBone) => IBounds;

    /**
     * Express the actual world point/directions relative to the current rest
     * joint.
     */
    local: (
      bone: AutoMovieHumanoidBone,
      world: IAutoMovieVector3,
      direction: IAutoMovieVector3,
      forward?: IAutoMovieVector3,
    ) => IAutoMovieHumanoidSurfaces.IFrame;

    /**
     * Actual anatomical station from rest joints, exact collider centre or a
     * level of the body's stature on a segment.
     */
    station: (
      station: IAutoMovieHumanoidSurfaceRegions.IOrigin,
    ) => IAutoMovieVector3;

    /** Actual farthest collider exit point for the current ray. */
    exit: (
      bone: AutoMovieHumanoidBone,
      origin: IAutoMovieVector3,
      direction: IAutoMovieVector3,
    ) => IAutoMovieVector3;

    /** Actual collider exit point and its physical outward normal. */
    surface: (
      bone: AutoMovieHumanoidBone,
      origin: IAutoMovieVector3,
      direction: IAutoMovieVector3,
    ) => IAutoMovieHumanoidSurfaceRays.ISurfacePoint;
  }

  /**
   * Prepare the fixed shape frame; every actual ray retains the original exact
   * intersection.
   */
  function prepareExit(
    frame: IAutoMovieRigidTransform,
    shape: IAutoMoviePhysicalShape,
  ): IExit {
    const parentPosition: IAutoMovieVector3 = frame.position;
    const centre: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      shape.transform.position,
    );
    centre.x = parentPosition.x + centre.x;
    centre.y = parentPosition.y + centre.y;
    centre.z = parentPosition.z + centre.z;
    if (shape.kind === "sphere")
      return prepareSphereExit(centre, shape.radius);
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      shape.transform.rotation,
    );
    if (shape.kind === "capsule") {
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        {
          x: 0,
          y: 1,
          z: 0,
        },
      );
      const halfAxis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        axis,
        shape.halfLength,
      );
      const a: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        centre,
        halfAxis,
      );
      const b: IAutoMovieVector3 = AutoMovieEngineVector3.add(centre, halfAxis);
      const exitA: IExit = prepareSphereExit(a, shape.radius);
      const exitB: IExit = prepareSphereExit(b, shape.radius);
      return (origin: IAutoMovieVector3, d: IAutoMovieVector3): number => {
        let far: number = Math.max(exitA(origin, d), exitB(origin, d));

        // The cylinder: the ray's component across the axis meets the radius.
        const oc: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          origin,
          a,
        );
        const dp: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          d,
          AutoMovieEngineVector3.scale(
            axis,
            AutoMovieEngineVector3.dot(d, axis),
          ),
        );
        const op: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          oc,
          AutoMovieEngineVector3.scale(
            axis,
            AutoMovieEngineVector3.dot(oc, axis),
          ),
        );
        const qa: number = AutoMovieEngineVector3.dot(dp, dp);
        if (qa > 1e-12) {
          const qb: number = AutoMovieEngineVector3.dot(op, dp);
          const disc: number =
            qb * qb -
            qa *
              (AutoMovieEngineVector3.dot(op, op) -
                shape.radius * shape.radius);
          if (disc >= 0) {
            const t: number = (-qb + Math.sqrt(disc)) / qa;
            const along: number = AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.add(
                oc,
                AutoMovieEngineVector3.scale(d, t),
              ),
              axis,
            );
            if (along >= 0 && along <= 2 * shape.halfLength)
              far = Math.max(far, t);
          }
        }
        return far;
      };
    }
    const inverse: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(rotation);
    const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] | undefined =
      shape.kind === "hull" ? AutoMovieEnginePhysics.physicalShapeHull(shape).faces : undefined;
    return (origin: IAutoMovieVector3, d: IAutoMovieVector3): number => {
      const o: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        {
          x: origin.x - centre.x,
          y: origin.y - centre.y,
          z: origin.z - centre.z,
        },
      );
      const dir: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        d,
      );
      let near: number = -Infinity;
      let far: number = Infinity;
      if (shape.kind === "hull") {
        // Clip the ray against every face plane: it enters through the planes
        // it runs against and leaves through the ones it runs with.
        for (const face of faces!) {
          const speed: number = AutoMovieEngineVector3.dot(face.normal, dir);
          const height: number =
            AutoMovieEngineVector3.dot(face.normal, o) - face.offset;
          if (Math.abs(speed) < 1e-12) {
            if (height > BOUNDARY) return -Infinity;
            continue;
          }
          if (speed < 0) near = Math.max(near, -height / speed);
          else far = Math.min(far, -height / speed);
        }
        return near <= far ? far : -Infinity;
      }
      if (shape.kind !== "box") {
        shape satisfies never;
        throw new Error("Unknown physical shape kind");
      }
      for (const k of ["x", "y", "z"] as const) {
        const h: number = shape.halfExtents[k];
        if (Math.abs(dir[k]) < 1e-12) {
          if (Math.abs(o[k]) > h + BOUNDARY) return -Infinity;
          continue;
        }
        const t1: number = (-h - o[k]) / dir[k];
        const t2: number = (h - o[k]) / dir[k];
        near = Math.max(near, Math.min(t1, t2));
        far = Math.min(far, Math.max(t1, t2));
      }
      return near <= far ? far : -Infinity;
    };
  }

  /**
   * Prepare a sphere's exit, preserving the ray-sphere discriminant and boundary
   * branch.
   */
  function prepareSphereExit(
    centre: IAutoMovieVector3,
    radius: number,
  ): IExit {
    return (
      origin: IAutoMovieVector3,
      direction: IAutoMovieVector3,
    ): number => {
      const oc: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        origin,
        centre,
      );
      const b: number = AutoMovieEngineVector3.dot(oc, direction);
      const disc: number =
        b * b - (AutoMovieEngineVector3.dot(oc, oc) - radius * radius);
      return disc < -BOUNDARY * radius
        ? -Infinity
        : -b + Math.sqrt(Math.max(0, disc));
    };
  }

  /** Where a ray leaves a segment's colliders, and the collider it leaves. */
  interface ITrace {
    /** The surface point, world metres. */
    point: IAutoMovieVector3;

    /** The ray's unit direction, world. */
    direction: IAutoMovieVector3;

    /** The collider left there. */
    left: IShapeReading;
  }

  /** A segment's neutral world-axis bounds, metres. */
  export interface IBounds {
    /** The least corner. */
    min: IAutoMovieVector3;

    /** The greatest corner. */
    max: IAutoMovieVector3;
  }
}

/**
 * Metres a station may sit outside a collider and still count as on it: the
 * colliders are closed sets, so a station on a face or a cap must not miss by
 * rounding.
 */
const BOUNDARY: number = 1e-9;
