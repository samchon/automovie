import {
  IAutoMovieDeliveryCrop,
  IAutoMoviePoseKeypoint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  IAutoMovieDeliveryCropNdc,
  IAutoMovieIntersectsPerspectiveFrustumBox,
  IAutoMovieIntersectsPerspectiveFrustumSegment,
  IAutoMovieIntersectsPerspectiveFrustumSphere,
  IAutoMovieProjectToNdc,
  IAutoMovieResolvePoseKeypoints,
  IAutoMovieResolvedCamera,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineMatrix4 } from "../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineDefaultKeypointBones } from "./AutoMovieEngineDefaultKeypointBones";
import { BOX_EDGES } from "./internal/BOX_EDGES";
import { DEFAULT_ASPECT } from "./internal/DEFAULT_ASPECT";
import type { INdcPoint } from "./internal/INdcPoint";
import { WHOLE_DELIVERY_CROP } from "./internal/WHOLE_DELIVERY_CROP";
import { frustumCorners } from "./internal/frustumCorners";
import { localSegmentMeetsPerspectiveFrustum } from "./internal/localSegmentMeetsPerspectiveFrustum";
import { segmentMeetsBox } from "./internal/segmentMeetsBox";
import { AutoMovieEngineCamera } from "./AutoMovieEngineCamera";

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
    const crop: IAutoMovieDeliveryCropNdc = deliveryCropNdc(props.crop);
    const halfX: number = props.halfY * props.aspect;
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      props.camera.rotation,
    );
    const corners: IAutoMovieVector3[] = AutoMovieEngineVector3.boxCorners(
      props.min,
      props.max,
    ).map(
      (corner: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(corner, props.camera.position),
        ),
    );
    for (const [from, to] of BOX_EDGES)
      if (
        localSegmentMeetsPerspectiveFrustum({
          from: corners[from]!,
          to: corners[to]!,
          near: props.near,
          far: props.far,
          halfX,
          halfY: props.halfY,
          crop,
        })
      )
        return true;
    const lens: IAutoMovieVector3[] = frustumCorners(props, halfX, crop);
    for (const [from, to] of BOX_EDGES)
      if (segmentMeetsBox(lens[from]!, lens[to]!, props.min, props.max))
        return true;
    return false;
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
    const rightDistance: number = local.x - depth * halfX * crop.right;
    const leftDistance: number = -local.x + depth * halfX * crop.left;
    const topDistance: number = local.y - depth * props.halfY * crop.top;
    const bottomDistance: number = -local.y + depth * props.halfY * crop.bottom;
    return (
      rightDistance <= props.radius * Math.hypot(1, halfX * crop.right) &&
      leftDistance <= props.radius * Math.hypot(1, halfX * crop.left) &&
      topDistance <= props.radius * Math.hypot(1, props.halfY * crop.top) &&
      bottomDistance <= props.radius * Math.hypot(1, props.halfY * crop.bottom)
    );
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
    return prepareNdcProjection(halfY, aspect, crop)(prepareCameraLocal(camera)(point));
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

  function prepareCameraLocal(
    camera: IAutoMovieResolvedCamera,
  ): (point: IAutoMovieVector3) => IAutoMovieVector3 {
    const inverse = AutoMovieEngineQuaternion.inverse(camera.rotation);
    return (point): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point, camera.position),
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
   * Project one posed actor's joints to normalized 2D frame keypoints, the
   * OpenPose-style conditioning automovie can emit exactly because it knows
   * every bone's 3D position.
   *
   * Forward kinematics resolves the pose in rig space, the actor's staged node
   * transform lifts each joint into scene world with the renderer's TRS order,
   * and the live camera, sampled at `time`, projects it through an optional
   * delivery crop. `x` grows rightward and `y` downward from the frame's
   * top-left corner, both in `[0, 1]` inside the frame. A joint behind the
   * camera, outside the clip range or outside the frame is still projected,
   * never clamped, because a clamped point reads as a false edge keypoint, and
   * is flagged `inFrame: false`. A requested joint the rig does not have yields
   * no keypoint. The order follows joints. FK uses default engine joint axes
   * and rest frames; coincidence with a renderer requires those same
   * conventions, and these numerical outputs establish no observed rendered
   * pixels.
   *
   * @param props The pose, rig, staged placement, camera, instant and output
   *   options.
   * @returns One keypoint per requested joint the rig has.
   */
  export function resolvePoseKeypoints(
    props: IAutoMovieResolvePoseKeypoints.IProps,
  ): IAutoMoviePoseKeypoint[] {
    const place = preparePoseKeypoints(props);
    return place(props.pose, () =>
      preparePoseKeypointCamera(props)(
        AutoMovieEngineCamera.prepareResolveCameraAt(
          props.camera.transform,
          props.cameraMotion ?? null,
          props.camera.id,
        )(props.time ?? 0),
      ),
    );
  }

  /** Read pose keypoints and world depth through one resolved camera. */
  export interface IPoseKeypointCamera {
    /** Project a named bone's world position through the delivery gate. */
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

  /** Prepare a rig and staged placement for projection of its live poses. */
  export function preparePoseKeypoints(
    props: Pick<IAutoMovieResolvePoseKeypoints.IProps, "skeleton" | "node" | "joints">,
  ): (
    pose: IAutoMovieResolvePoseKeypoints.IProps["pose"],
    readCamera: () => IPoseKeypointCamera,
  ) => IAutoMoviePoseKeypoint[] {
    const joints = props.joints ?? AutoMovieEngineDefaultKeypointBones;
    const topology = AutoMovieEngineKinematics.indexSkeletonTopology(props.skeleton);
    const resolve = AutoMovieEngineKinematics.prepareResolvePose(
      props.skeleton,
      undefined,
      undefined,
      topology,
      joints,
    );
    const resolvedBones = topology.reachableBones.filter((bone) => joints.includes(bone));
    const requested = joints.flatMap((bone) => {
      const place = resolvedBones.indexOf(bone);
      return place === -1 ? [] : [{ bone, place }];
    });
    const world: number[] = AutoMovieEngineMatrix4.compose(
      props.node.transform.translation,
      props.node.transform.rotation,
      props.node.transform.scale,
    );
    return (pose, readCamera): IAutoMoviePoseKeypoint[] => {
      const resolved = resolve(pose);
      const camera: IPoseKeypointCamera = readCamera();
      return requested.map(({ bone, place }): IAutoMoviePoseKeypoint =>
        camera.keypoint(
          bone,
          AutoMovieEngineMatrix4.transformPoint(world, resolved[place]!.worldPosition),
        ),
      );
    };
  }
}
