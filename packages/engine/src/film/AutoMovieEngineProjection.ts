import {
  AutoMovieHumanoidBone,
  IAutoMovieDeliveryCrop,
  IAutoMoviePoseKeypoint,
  IAutoMovieVector3,
  type IAutoMovieDeliveryCropNdc,
  type IAutoMovieIntersectsPerspectiveFrustumBox,
  type IAutoMovieIntersectsPerspectiveFrustumSegment,
  type IAutoMovieIntersectsPerspectiveFrustumSphere,
  type IAutoMovieProjectToNdc,
  type IAutoMovieResolvePoseKeypoints,
  type IAutoMovieResolvedBones,
  type IAutoMovieResolvedCamera,
  type IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieEngineDefaultKeypointBones } from "./AutoMovieEngineDefaultKeypointBones";
import { deliveryCropNdc as deliveryCropNdcImplementation } from "../internal/camera-projection/deliveryCropNdc";
import { intersectsPerspectiveFrustumBox as intersectsPerspectiveFrustumBoxImplementation } from "../internal/camera-projection/intersectsPerspectiveFrustumBox";
import { intersectsPerspectiveFrustumSegment as intersectsPerspectiveFrustumSegmentImplementation } from "../internal/camera-projection/intersectsPerspectiveFrustumSegment";
import { intersectsPerspectiveFrustumSphere as intersectsPerspectiveFrustumSphereImplementation } from "../internal/camera-projection/intersectsPerspectiveFrustumSphere";
import { prepareKeypointProjection } from "../internal/camera-projection/prepareKeypointProjection";
import { preparePerspectiveFrustumSphere as preparePerspectiveFrustumSphereImplementation } from "../internal/camera-projection/preparePerspectiveFrustumSphere";
import { preparePoseKeypointCamera as preparePoseKeypointCameraImplementation } from "../internal/camera-projection/preparePoseKeypointCamera";
import { prepareScenePoseKeypoints as prepareScenePoseKeypointsImplementation } from "../internal/camera-projection/prepareScenePoseKeypoints";
import { projectToNdc as projectToNdcImplementation } from "../internal/camera-projection/projectToNdc";
import { resolveDeliveryCrop } from "../internal/camera-projection/resolveDeliveryCrop";
import { resolvePoseKeypoints as resolvePoseKeypointsImplementation } from "../internal/camera-projection/resolvePoseKeypoints";

/** Project points and volumes through a perspective camera and its delivery crop. */
export namespace AutoMovieEngineProjection {
  /**
   * Test a world-space axis-aligned box against the delivery frustum.
   *
   * Use finite, ordered bounds in metres and a valid lens. Touching counts. An omitted crop uses the whole gate, and a malformed crop throws `RangeError`.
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
   */
  export function resolveAutoMovieDeliveryCrop(
    crop: IAutoMovieDeliveryCrop | undefined,
  ): IAutoMovieDeliveryCrop {
    return resolveDeliveryCrop(crop);
  }

  /**
   * Project one staged pose through a sampled shot camera.
   *
   * Only the camera samples shot-local seconds. Forward kinematics includes the pose root and uses rig axes or engine defaults. Keypoints follow the requested order and omit missing bones.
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
    /** Omit to use {@link AutoMovieEngineDefaultKeypointBones}. */
    readonly joints?: readonly AutoMovieHumanoidBone[];
  }

  /**
   * Bind keypoint projection for bones already in scene-world metres.
   *
   * Reads skip absent slots and preserve the order and repetitions of requested joints.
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
