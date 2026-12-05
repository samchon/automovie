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
   * Test a world-space axis-aligned box against the delivery frustum.
   *
   * Use finite, ordered bounds in metres and a valid lens. Touching counts. An omitted crop uses the whole gate, and a malformed crop throws `RangeError`.
   */
  export function intersectsPerspectiveFrustumBox(
    props: IAutoMovieIntersectsPerspectiveFrustumBox.IProps,
  ): boolean {
    return projectFrustumBox(props, deliveryCropNdc(props.crop));
  }

  /**
   * Clip a world-space segment to the delivery frustum.
   *
   * Use ordered clip depths in metres and a valid lens. Touching counts. An omitted crop uses the whole gate, and a malformed crop throws `RangeError`.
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
   * Cull a world-space sphere against the delivery frustum.
   *
   * Use world metres, finite geometry, valid lens scalars and a unit camera rotation. The plane tests can admit spheres near corners. A negative radius returns false. Crop validation occurs only after the radius and depth checks.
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
    return prepareNdcProjection(halfY, aspect, crop)(
      prepareCameraLocal(camera)(point),
    );
  }

  /**
   * Convert a validated delivery crop to uncropped frame NDC.
   *
   * An omitted crop uses the whole gate. A malformed crop throws `RangeError`.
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
   * Copy a delivery crop or return the whole gate when it is omitted.
   *
   * Edges use fractions from the top-left of the uncropped raster. Nonfinite edges, edges outside `[0, 1]`, and empty or inverted axes throw `RangeError`.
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
   * Project one staged pose through a sampled shot camera.
   *
   * Only the camera samples shot-local seconds. Forward kinematics includes the pose root and uses rig axes or engine defaults. Keypoints follow the requested order and omit missing bones.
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
