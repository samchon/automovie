import {
  AutoMovieHumanoidBone,
  IAutoMovieDeliveryCrop,
  IAutoMoviePoseKeypoint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  type IAutoMovieDeliveryCropNdc,
  type IAutoMovieIntersectsPerspectiveFrustumBox,
  type IAutoMovieIntersectsPerspectiveFrustumSegment,
  type IAutoMovieIntersectsPerspectiveFrustumSphere,
  type IAutoMovieProjectToNdc,
  type IAutoMovieResolvePoseKeypoints,
  type IAutoMovieResolvedBone,
  type IAutoMovieResolvedBones,
  type IAutoMovieResolvedCamera,
  type IAutoMovieSkeletonTopology,
  type IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineMatrix4 } from "../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineCamera } from "./AutoMovieEngineCamera";
import { AutoMovieEngineDefaultKeypointBones } from "./AutoMovieEngineDefaultKeypointBones";
import { DEFAULT_ASPECT } from "../internal/film-shared/DEFAULT_ASPECT";
import type { INdcPoint } from "../internal/camera-projection/INdcPoint";
import { WHOLE_DELIVERY_CROP } from "../internal/camera-projection/WHOLE_DELIVERY_CROP";
import { localSegmentMeetsPerspectiveFrustum } from "../internal/camera-projection/localSegmentMeetsPerspectiveFrustum";
import { prepareCameraLocal } from "../internal/camera-projection/prepareCameraLocal";
import { projectFrustumBox } from "../internal/camera-projection/projectFrustumBox";

/** Project points and volumes through a perspective camera and its delivery crop. */
export namespace AutoMovieEngineProjection {
  /**
   * Whether a world-space axis-aligned box intersects a perspective-camera
   * frustum under finite, ordered geometry and a valid lens.
   *
   * Both bodies are convex, and two convex polyhedra meet exactly when an edge
   * of one meets the other: every vertex of the intersection is a vertex of one
   * body lying inside the other, or a crossing of one body's edge with the
   * other's face, and each of those puts some edge of one body inside the
   * other. So the twelve box edges are clipped against the frustum's six
   * half-spaces, and the twelve frustum edges against the box's three slabs.
   * Neither half alone is the answer: a box small enough to sit inside the
   * frame is found only by the first, and a frustum that pierces a mass far
   * wider than itself, a camera standing inside a crowd or above one, only by
   * the second. Touching counts as meeting, and a malformed crop throws the
   * `RangeError` of {@link deliveryCropNdc}.
   *
   * This is what a required subject with a real extent is judged against in
   * `realizeShotContract`. A segment through one point cannot answer for a
   * mass: it reports a crowd absent whenever the frame holds its flank instead
   * of its middle, and present whenever that one point is on screen no matter
   * where the rest of the unit stands.
   *
   * @param props.camera Camera placement, looking down its local −Z.
   * @param props.min Minimum world corner of the box, in metres.
   * @param props.max Maximum world corner of the box, in metres.
   * @param props.near Near clip depth in metres.
   * @param props.far Far clip depth in metres.
   * @param props.halfY Vertical half-field tangent, `tan(fovY / 2)`.
   * @param props.aspect Frame width over height.
   * @param props.crop Delivery crop, or the whole gate when omitted.
   * @returns True when the box and the frustum share at least one point.
   */
  export function intersectsPerspectiveFrustumBox(
    props: IAutoMovieIntersectsPerspectiveFrustumBox.IProps,
  ): boolean {
    return projectFrustumBox(props, deliveryCropNdc(props.crop));
  }

  /**
   * Whether a world-space segment intersects a perspective-camera frustum.
   *
   * The frustum is the intersection of six half-spaces, so it is convex and the
   * segment is clipped against them one plane at a time in its own parameter.
   * Each plane is linear in camera-local coordinates, which gives algebraic
   * crossings rather than chosen samples. This is why the helper exists: a
   * close shot frames the band between roughly 0.71 and 0.99 of a subject's
   * height, so neither end of the subject is on screen while its middle fills
   * the frame. Testing chosen points, the base, the top or the midpoint,
   * reports such a subject absent; clipping finds it. Touching a face counts as
   * meeting it, and a malformed crop throws the `RangeError` of
   * {@link deliveryCropNdc}.
   *
   * @param props.camera Camera placement, looking down its local −Z.
   * @param props.from Segment start in world metres.
   * @param props.to Segment end in world metres.
   * @param props.near Near clip depth in metres.
   * @param props.far Far clip depth in metres.
   * @param props.halfY Vertical half-field tangent, `tan(fovY / 2)`.
   * @param props.aspect Frame width over height.
   * @param props.crop Delivery crop, or the whole gate when omitted.
   * @returns True when some point of the segment lies inside or on the frustum.
   */
  export function intersectsPerspectiveFrustumSegment(
    props: IAutoMovieIntersectsPerspectiveFrustumSegment.IProps,
  ): boolean {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      props.camera.rotation,
    );
    function local(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point, props.camera.position),
      );
    }
    return localSegmentMeetsPerspectiveFrustum({
      from: local(props.from),
      to: local(props.to),
      near: props.near,
      far: props.far,
      halfX: props.halfY * props.aspect,
      halfY: props.halfY,
      crop: deliveryCropNdc(props.crop),
    });
  }

  /**
   * Whether a world-space sphere may intersect a perspective-camera frustum.
   *
   * The sphere's centre is brought into the camera frame and its signed
   * distance to each of the six planes compared with the radius. Each side
   * plane passes through the lens, and its distance is normalized by the
   * plane's own `hypot(1, tangent)`, so callers must not approximate the radius
   * by padding projected NDC coordinates. Like every plane-by-plane sphere test
   * this is conservative near the frustum's edges and corners: a sphere just
   * outside a corner yet within `radius` of both adjacent planes answers true.
   * Under exact-real arithmetic the geometric approximation errs toward
   * visible: the viewer's formation culling keeps such a member drawn, and
   * `measureAutoMovieGeometry` counts it as visible. A non-finite or negative
   * radius answers false. A malformed crop throws the RangeError of
   * deliveryCropNdc only if radius and depth checks reach the side planes; an
   * earlier false result skips that conversion. Finite centres, valid lens
   * scalars, nearly unit camera rotation and representable intermediate
   * products are premises; boundary rounding is not certified.
   *
   * @param props.camera Camera placement, looking down its local −Z.
   * @param props.center Sphere centre in world metres.
   * @param props.radius Sphere radius in metres.
   * @param props.near Near clip depth in metres.
   * @param props.far Far clip depth in metres.
   * @param props.halfY Vertical half-field tangent, `tan(fovY / 2)`.
   * @param props.aspect Frame width over height.
   * @param props.crop Delivery crop, or the whole gate when omitted.
   * @returns False only when the sphere is wholly outside some frustum plane.
   */
  export function intersectsPerspectiveFrustumSphere(
    props: IAutoMovieIntersectsPerspectiveFrustumSphere.IProps,
  ): boolean {
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(props.camera.rotation),
      AutoMovieEngineVector3.subtract(props.center, props.camera.position),
    );
    const depth: number = -local.z;
    if (
      props.radius < 0 ||
      depth + props.radius < props.near ||
      depth - props.radius > props.far
    )
      return false;
    const halfX: number = props.halfY * props.aspect;
    const crop: IAutoMovieDeliveryCropNdc = deliveryCropNdc(props.crop);
    return sphereMeetsSidePlanes(
      local,
      depth,
      props.radius,
      halfX,
      props.halfY,
      crop,
    );
  }

  /**
   * Prepare conservative sphere culling for one fixed camera and delivery gate.
   *
   * Hold the resolved camera and lens fixed across reads. Each centre and
   * radius is in world metres. The reader uses the same six plane tests as
   * {@link intersectsPerspectiveFrustumSphere}. A malformed crop is reported
   * on a read that reaches the side planes, after the radius and depth checks.
   *
   * @param props The fixed camera placement, clip depths, field of view, aspect and crop.
   * @returns A reader that accepts a sphere centre and radius.
   */
  export function preparePerspectiveFrustumSphere(
    props: Omit<
      IAutoMovieIntersectsPerspectiveFrustumSphere.IProps,
      "center" | "radius"
    >,
  ): (center: IAutoMovieVector3, radius: number) => boolean {
    const { near, far, halfY } = props;
    const localAt = prepareCameraLocal(props.camera);
    const halfX: number = halfY * props.aspect;
    const sides = prepareSphereSidePlanes(halfX, halfY, props.crop);
    return (center, radius): boolean => {
      const local: IAutoMovieVector3 = localAt(center);
      const depth: number = -local.z;
      return radius < 0 || depth + radius < near || depth - radius > far
        ? false
        : sides(local, depth, radius);
    };
  }

  /**
   * Project a world point into the delivered frame's normalized device
   * coordinates.
   *
   * The camera looks down its local −Z, as glTF cameras do, so `depth =
   * −localZ` is positive in front of the lens, and NDC is `local / (depth ·
   * halfY)` vertically and `local / (depth · halfY · aspect)` horizontally.
   * With a crop, NDC is rescaled so the crop window spans `[−1, 1]` on both
   * axes; without one, the whole gate does. Behind the lens (`depth <= 0`) the
   * NDC is meaningless and at `depth = 0` it is infinite or `NaN`: this never
   * clamps, and the caller reads `depth`, the near and far bounds and the `[−1,
   * 1]` rectangle to decide. A malformed crop throws the `RangeError` of
   * {@link deliveryCropNdc}.
   *
   * @param camera Camera placement, looking down its local −Z.
   * @param point World point in metres.
   * @param halfY Vertical half-field tangent, `tan(fovY / 2)`.
   * @param aspect Frame width over height.
   * @param crop Delivery crop, or the whole gate when omitted.
   * @returns NDC on both axes and the viewing depth in metres.
   */
  export function projectToNdc(
    camera: IAutoMovieResolvedCamera,
    point: IAutoMovieVector3,
    halfY: number,
    aspect: number,
    crop?: IAutoMovieDeliveryCrop,
  ): IAutoMovieProjectToNdc.IResult {
    return prepareNdcProjection(halfY, aspect, crop)(
      prepareCameraLocal(camera)(point),
    );
  }

  /**
   * Validate one delivery crop and restate it in the uncropped frame's
   * normalized device coordinates.
   *
   * An omitted crop is the whole gate. A malformed one throws the `RangeError`
   * of {@link resolveDeliveryCrop} rather than being clamped, so a frustum test
   * never silently clips against a window nobody could deliver.
   *
   * @param crop The delivery crop, or `undefined` for the whole gate.
   * @returns A new NDC restatement of the crop.
   */
  export function deliveryCropNdc(
    crop: IAutoMovieDeliveryCrop | undefined,
  ): IAutoMovieDeliveryCropNdc {
    const resolved: IAutoMovieDeliveryCrop = resolveAutoMovieDeliveryCrop(crop);
    return {
      left: 2 * resolved.left - 1,
      right: 2 * resolved.right - 1,
      top: 1 - 2 * resolved.top,
      bottom: 1 - 2 * resolved.bottom,
      width: resolved.right - resolved.left,
      height: resolved.bottom - resolved.top,
      whole:
        resolved.left === 0 &&
        resolved.top === 0 &&
        resolved.right === 1 &&
        resolved.bottom === 1,
    };
  }

  /**
   * Validate one delivery-gate crop and return a copy of it, or of the whole
   * gate when it is omitted.
   *
   * Edges are fractions of the uncropped raster with a top-left origin, so the
   * same window holds at every output resolution. A crop is accepted when every
   * edge is finite and within `[0, 1]`, `left < right` and `top < bottom`. The
   * result never aliases the caller's object, so render and review consumers
   * share values without sharing mutation.
   *
   * @param crop The authored window, or `undefined` for the whole gate.
   * @returns A fresh crop with the same four edges.
   * @throws {RangeError} When an edge is outside `[0, 1]`, or the window is
   *   empty or inverted on either axis.
   */
  export function resolveAutoMovieDeliveryCrop(
    crop: IAutoMovieDeliveryCrop | undefined,
  ): IAutoMovieDeliveryCrop {
    const resolved: IAutoMovieDeliveryCrop = crop ?? WHOLE_DELIVERY_CROP;
    if (
      [resolved.left, resolved.top, resolved.right, resolved.bottom].every(
        (edge: number): boolean => edge >= 0 && edge <= 1,
      ) === false ||
      resolved.left >= resolved.right ||
      resolved.top >= resolved.bottom
    )
      throw new RangeError(
        "Delivery crop edges must be normalized to [0, 1], and ordered left < right and top < bottom.",
      );
    return { ...resolved };
  }

  /**
   * Project a supplied pose through its staged node and sampled camera.
   *
   * The pose already belongs to the requested instant. Only the camera reads
   * `time`, in shot-local seconds. Forward kinematics uses the rig's joint axes
   * or the engine defaults and includes the pose root.
   *
   * @param props Pose, rig, node placement, camera and delivery options.
   * @returns Keypoints in requested order, omitting absent bones.
   */
  export function resolvePoseKeypoints(
    props: IAutoMovieResolvePoseKeypoints.IProps,
  ): IAutoMoviePoseKeypoint[] {
    const topology: IAutoMovieSkeletonTopology =
      AutoMovieEngineKinematics.indexSkeletonTopology(props.skeleton);
    const joints: AutoMovieHumanoidBone[] = (
      props.joints ?? AutoMovieEngineDefaultKeypointBones
    ).filter((bone: AutoMovieHumanoidBone): boolean =>
      topology.reachableBones.includes(bone),
    );
    const resolve = AutoMovieEngineKinematics.prepareResolvePoseMap(
      props.skeleton,
      undefined,
      undefined,
      topology,
      joints,
    );
    const project = prepareScenePoseKeypoints({ joints }, props.node.transform);
    const bones: IAutoMovieResolvedBones = resolve(props.pose);
    const camera: IPoseKeypointCamera = preparePoseKeypointCamera(props)(
      AutoMovieEngineCamera.prepareResolveCameraAt(
        props.camera.transform,
        props.cameraMotion ?? null,
        props.camera.id,
      )(props.time ?? 0),
    );
    return project(bones, camera);
  }

  /** Read pose keypoints and world depth through one resolved camera. */
  export interface IPoseKeypointCamera {
    /**
     * Project a named bone's world position from the delivery gate's top left.
     *
     * The top and left edges are zero. The bottom and right edges are one.
     * The frame and depth limits are inclusive. Coordinates outside are
     * unclamped, and their keypoint carries `inFrame: false`.
     */
    keypoint: (
      bone: IAutoMoviePoseKeypoint["bone"],
      point: IAutoMovieVector3,
    ) => IAutoMoviePoseKeypoint;

    /** Read viewing depth in metres without applying the delivery gate. */
    depth: (point: IAutoMovieVector3) => number;
  }

  /** Prepare fixed optics once and bind each resolved camera's placement. */
  export function preparePoseKeypointCamera(
    props: Pick<IAutoMovieResolvePoseKeypoints.IProps, "camera" | "aspect" | "crop">,
  ): (lens: IAutoMovieResolvedCamera) => IPoseKeypointCamera {
    const halfY: number = Math.tan((props.camera.fovY * Math.PI) / 360);
    const aspect: number = props.aspect ?? DEFAULT_ASPECT;
    const project = prepareNdcProjection(halfY, aspect, props.crop);
    const { near, far } = props.camera;
    return (lens): IPoseKeypointCamera => {
      const local = prepareCameraLocal(lens);
      return {
        keypoint: (bone, point): IAutoMoviePoseKeypoint => {
          const projected: INdcPoint = project(local(point));
          return {
            bone,
            x: (projected.ndcX + 1) / 2,
            y: (1 - projected.ndcY) / 2,
            inFrame:
              projected.depth >= near &&
              projected.depth <= far &&
              Math.abs(projected.ndcX) <= 1 &&
              Math.abs(projected.ndcY) <= 1,
          };
        },
        depth: (point): number => -local(point).z,
      };
    };
  }

  /** Joint selection in output order, including repeats. */
  export interface IKeypointDemand {
    /** Omit to use {@link AutoMovieEngineDefaultKeypointBones}. */
    readonly joints?: readonly AutoMovieHumanoidBone[];
  }

  /**
   * Prepare projection for bones already placed in scene-world metres.
   *
   * Each read uses the requested canonical slots and skips absent slots.
   * Repeated joints produce separate keypoints in the requested order.
   *
   * @param demand Joint selection, fixed across reads.
   * @returns A reader of scene-world bones and a bound camera.
   */
  export function preparePoseKeypoints(
    demand: IKeypointDemand,
  ): (
    bones: IAutoMovieResolvedBones,
    camera: IPoseKeypointCamera,
  ) => IAutoMoviePoseKeypoint[] {
    return prepareKeypointProjection(demand);
  }

  /**
   * Prepare projection for resolved bones in a scene node's local frame.
   *
   * The bones include the sampled pose root. Each present joint point is
   * scaled, rotated and translated by the fixed node placement before lens
   * projection.
   *
   * @param demand Joint selection, fixed across reads.
   * @param placement The node's model-to-world transform.
   * @returns A reader of node-local bones and a bound camera.
   */
  export function prepareScenePoseKeypoints(
    demand: IKeypointDemand,
    placement: IAutoMovieTransform,
  ): (
    bones: IAutoMovieResolvedBones,
    camera: IPoseKeypointCamera,
  ) => IAutoMoviePoseKeypoint[] {
    return prepareKeypointProjection(
      demand,
      AutoMovieEngineMatrix4.compose(
        placement.translation,
        placement.rotation,
        placement.scale,
      ),
    );
  }

  function prepareSphereSidePlanes(
    halfX: number,
    halfY: number,
    authored: IAutoMovieDeliveryCrop | undefined,
  ): (local: IAutoMovieVector3, depth: number, radius: number) => boolean {
    let crop: IAutoMovieDeliveryCropNdc;
    try {
      crop = deliveryCropNdc(authored);
    } catch (error) {
      return (): never => {
        throw error;
      };
    }
    const scales: ISphereSideScales = {
      right: Math.hypot(1, halfX * crop.right),
      left: Math.hypot(1, halfX * crop.left),
      top: Math.hypot(1, halfY * crop.top),
      bottom: Math.hypot(1, halfY * crop.bottom),
    };
    return (local, depth, radius): boolean =>
      sphereMeetsSidePlanes(local, depth, radius, halfX, halfY, crop, scales);
  }

  function sphereMeetsSidePlanes(
    local: IAutoMovieVector3,
    depth: number,
    radius: number,
    halfX: number,
    halfY: number,
    crop: IAutoMovieDeliveryCropNdc,
    scales?: ISphereSideScales,
  ): boolean {
    const rightDistance: number = local.x - depth * halfX * crop.right;
    const leftDistance: number = -local.x + depth * halfX * crop.left;
    const topDistance: number = local.y - depth * halfY * crop.top;
    const bottomDistance: number = -local.y + depth * halfY * crop.bottom;
    return (
      rightDistance <=
        radius * (scales?.right ?? Math.hypot(1, halfX * crop.right)) &&
      leftDistance <=
        radius * (scales?.left ?? Math.hypot(1, halfX * crop.left)) &&
      topDistance <=
        radius * (scales?.top ?? Math.hypot(1, halfY * crop.top)) &&
      bottomDistance <=
        radius * (scales?.bottom ?? Math.hypot(1, halfY * crop.bottom))
    );
  }

  function prepareNdcProjection(
    halfY: number,
    aspect: number,
    crop: IAutoMovieDeliveryCrop | undefined,
  ): (local: IAutoMovieVector3) => INdcPoint {
    let gate: IAutoMovieDeliveryCropNdc;
    try {
      gate = deliveryCropNdc(crop);
    } catch (error) {
      return (): never => {
        throw error;
      };
    }
    const centerX: number = (gate.left + gate.right) / 2;
    const centerY: number = (gate.bottom + gate.top) / 2;
    return (local): INdcPoint => {
      const depth: number = -local.z;
      const ndcX: number = local.x / (depth * halfY * aspect);
      const ndcY: number = local.y / (depth * halfY);
      return gate.whole
        ? { ndcX, ndcY, depth }
        : {
            ndcX: (ndcX - centerX) / gate.width,
            ndcY: (ndcY - centerY) / gate.height,
            depth,
          };
    };
  }

  function prepareKeypointProjection(
    demand: IKeypointDemand,
    world?: readonly number[],
  ): (
    bones: IAutoMovieResolvedBones,
    camera: IPoseKeypointCamera,
  ) => IAutoMoviePoseKeypoint[] {
    const joints: readonly AutoMovieHumanoidBone[] =
      demand.joints ?? AutoMovieEngineDefaultKeypointBones;
    const first: (number | undefined)[] = [];
    let repeated: boolean = false;
    const requested: IKeypointSlot[] = joints.map(
      (bone: AutoMovieHumanoidBone, index: number): IKeypointSlot => {
        const slot: number = AutoMovieEngineBoneIndex[bone];
        const original: number | undefined = first[slot];
        first[slot] ??= index;
        repeated ||= original !== undefined;
        return { bone, slot, original };
      },
    );
    return (bones, camera): IAutoMoviePoseKeypoint[] => {
      const result: IAutoMoviePoseKeypoint[] = [];
      let present: number = 0;
      for (let i: number = 0; i < requested.length; ++i) {
        const { bone, slot, original } = requested[i]!;
        if (original === undefined) {
          const resolved: IAutoMovieResolvedBone | undefined = bones[slot];
          if (resolved === undefined) continue;
          result[repeated ? i : present] = camera.keypoint(
            bone,
            world === undefined
              ? resolved.worldPosition
              : AutoMovieEngineMatrix4.transformPoint(
                  world,
                  resolved.worldPosition,
                ),
          );
        } else {
          const point: IAutoMoviePoseKeypoint | undefined = result[original];
          if (point === undefined) continue;
          result[i] = { ...point };
        }
        ++present;
      }
      // Repeats refer to request positions until all points have been read.
      if (repeated && present !== result.length) {
        let write: number = 0;
        for (let i: number = 0; i < result.length; ++i) {
          const point: IAutoMoviePoseKeypoint | undefined = result[i];
          if (point !== undefined) result[write++] = point;
        }
        result.length = present;
      }
      return result;
    };
  }

  interface IKeypointSlot {
    readonly bone: AutoMovieHumanoidBone;
    readonly slot: number;
    readonly original: number | undefined;
  }

  interface ISphereSideScales {
    readonly right: number;
    readonly left: number;
    readonly top: number;
    readonly bottom: number;
  }
}
