import {
  AutoMovieHumanoidBone,
  IAutoMovieDeliveryCrop,
  IAutoMoviePoseKeypoint,
  IAutoMovieVector3,
  type IAutoMovieDeliveryCropNdc,
  type IAutoMovieInspectionCamera,
  type IAutoMovieIntersectsPerspectiveFrustumBox,
  type IAutoMovieIntersectsPerspectiveFrustumSegment,
  type IAutoMovieIntersectsPerspectiveFrustumSphere,
  type IAutoMoviePinholeCamera,
  type IAutoMovieProjectToNdc,
  type IAutoMovieResolvePoseKeypoints,
  type IAutoMovieResolvedBones,
  type IAutoMovieResolvedCamera,
  type IAutoMovieTransform,
} from "@automovie/interface";

import { deliveryCropNdc as deliveryCropNdcImplementation } from "../../internal/camera-projection/deliveryCropNdc";
import { intersectsPerspectiveFrustumBox as intersectsPerspectiveFrustumBoxImplementation } from "../../internal/camera-projection/intersectsPerspectiveFrustumBox";
import { intersectsPerspectiveFrustumSegment as intersectsPerspectiveFrustumSegmentImplementation } from "../../internal/camera-projection/intersectsPerspectiveFrustumSegment";
import { intersectsPerspectiveFrustumSphere as intersectsPerspectiveFrustumSphereImplementation } from "../../internal/camera-projection/intersectsPerspectiveFrustumSphere";
import { prepareKeypointProjection } from "../../internal/camera-projection/prepareKeypointProjection";
import { preparePerspectiveFrustumSphere as preparePerspectiveFrustumSphereImplementation } from "../../internal/camera-projection/preparePerspectiveFrustumSphere";
import { preparePoseKeypointCamera as preparePoseKeypointCameraImplementation } from "../../internal/camera-projection/preparePoseKeypointCamera";
import { prepareScenePoseKeypoints as prepareScenePoseKeypointsImplementation } from "../../internal/camera-projection/prepareScenePoseKeypoints";
import { projectToNdc as projectToNdcImplementation } from "../../internal/camera-projection/projectToNdc";
import { readPinholeCamera as readPinholeCameraImplementation } from "../../internal/camera-projection/readPinholeCamera";
import { resolveDeliveryCrop } from "../../internal/camera-projection/resolveDeliveryCrop";
import { resolvePoseKeypoints as resolvePoseKeypointsImplementation } from "../../internal/camera-projection/resolvePoseKeypoints";
import type { AutoMovieCoreDefaultKeypointBones } from "../composition/AutoMovieCoreDefaultKeypointBones";

/** Project points and volumes through a perspective camera and its delivery crop. */
export namespace AutoMovieCoreProjection {
  /**
   * Test a world-space axis-aligned box against the delivery frustum.
   *
   * Use finite, ordered bounds in metres and a valid lens. Touching counts. An omitted crop uses the whole gate, and a malformed crop throws `RangeError`.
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
    return intersectsPerspectiveFrustumBoxImplementation(props);
  }

  /**
   * Clip a world-space segment to the delivery frustum.
   *
   * Use ordered clip depths in metres and a valid lens. Touching counts. An omitted crop uses the whole gate, and a malformed crop throws `RangeError`.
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
    return intersectsPerspectiveFrustumSegmentImplementation(props);
  }

  /**
   * Cull a world-space sphere against the delivery frustum.
   *
   * Use world metres, finite geometry, valid lens scalars and a unit camera rotation. The plane tests can admit spheres near corners. A negative radius returns false. Crop validation occurs only after the radius and depth checks.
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
    return intersectsPerspectiveFrustumSphereImplementation(props);
  }

  /**
   * Bind sphere culling to one camera and delivery gate.
   *
   * Keep the camera and lens fixed. Centre and radius use world metres. A malformed crop throws only on a read that reaches the side-plane checks.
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
    return preparePerspectiveFrustumSphereImplementation(props);
  }

  /**
   * Project a world point into the delivery crop's normalized device coordinates.
   *
   * The camera looks down local −Z and depth is in metres. NDC is undefined geometrically at nonpositive depth and is left unclamped. An omitted crop uses the whole gate. A malformed crop throws `RangeError`.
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
    return projectToNdcImplementation(camera, point, halfY, aspect, crop);
  }

  /**
   * Convert a validated delivery crop to uncropped frame NDC.
   *
   * An omitted crop uses the whole gate. A malformed crop throws `RangeError`.
   *
   * @param crop The delivery crop, or `undefined` for the whole gate.
   * @returns A new NDC restatement of the crop.
   */
  export function deliveryCropNdc(
    crop: IAutoMovieDeliveryCrop | undefined,
  ): IAutoMovieDeliveryCropNdc {
    return deliveryCropNdcImplementation(crop);
  }

  /**
   * Copy a delivery crop or return the whole gate when it is omitted.
   *
   * Edges use fractions from the top-left of the uncropped raster. Nonfinite edges, edges outside `[0, 1]`, and empty or inverted axes throw `RangeError`.
   *
   * @param crop The authored window, or `undefined` for the whole gate.
   * @returns A fresh crop with the same four edges.
   * @throws {RangeError} When an edge is outside `[0, 1]`, or the window is
   *   empty or inverted on either axis.
   */
  export function resolveAutoMovieDeliveryCrop(
    crop: IAutoMovieDeliveryCrop | undefined,
  ): IAutoMovieDeliveryCrop {
    return resolveDeliveryCrop(crop);
  }

  /**
   * Restate an applied WebGL projection as a pinhole camera in the OpenCV and
   * COLMAP convention.
   *
   * The matrices already hold the delivery crop and zoom, so the intrinsics
   * hold them too.
   *
   * @param projection The raster and the applied column-major matrices.
   * @returns The intrinsics in pixels and the world-to-camera pose in metres.
   * @throws {RangeError} When the projection is orthographic or skewed, or the
   *   view is not rigid.
   */
  export function readPinholeCamera(
    projection: IAutoMovieInspectionCamera.IProjectionIdentity,
  ): IAutoMoviePinholeCamera {
    return readPinholeCameraImplementation(projection);
  }

  /**
   * Project one staged pose through a sampled shot camera.
   *
   * Only the camera samples shot-local seconds. Forward kinematics includes the pose root and uses rig axes or engine defaults. Keypoints follow the requested order and omit missing bones.
   *
   * @param props Pose, rig, node placement, camera and delivery options.
   * @returns Keypoints in requested order, omitting absent bones.
   */
  export function resolvePoseKeypoints(
    props: IAutoMovieResolvePoseKeypoints.IProps,
  ): IAutoMoviePoseKeypoint[] {
    return resolvePoseKeypointsImplementation(props);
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
    return preparePoseKeypointCameraImplementation(props);
  }

  /** Joint selection in output order, including repeats. */
  export interface IKeypointDemand {
    /** Omit to use {@link AutoMovieCoreDefaultKeypointBones}. */
    readonly joints?: readonly AutoMovieHumanoidBone[];
  }

  /**
   * Bind keypoint projection for bones already in scene-world metres.
   *
   * Reads skip absent slots and preserve the order and repetitions of requested joints.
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
   * Bind keypoint projection for bones in a node's local frame.
   *
   * The bones already include the sampled pose root. Apply the fixed node placement before lens projection.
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
    return prepareScenePoseKeypointsImplementation(demand, placement);
  }
}
