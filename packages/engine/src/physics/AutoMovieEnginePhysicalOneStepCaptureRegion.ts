// Ported from IHMC Open Robotics Software, tag 201903_Stable (Apache-2.0):
// ihmc-common-walking-control-modules/src/main/java/us/ihmc/
// commonWalkingControlModules/captureRegion/OneStepCaptureRegionCalculator.java,
// calculateReachableRegions l.102-123 and calculateCaptureRegion l.139-235;
// captureRegion/CaptureRegionMathTools.java l.17-102.
import type {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";
import { PHYSICAL_CAPTURE_REGION_APPROXIMATION_MULTIPLIER } from "../internal/physical-push-recovery/PHYSICAL_CAPTURE_REGION_APPROXIMATION_MULTIPLIER";
import { PHYSICAL_CAPTURE_REGION_KINEMATIC_LIMIT_POINTS } from "../internal/physical-push-recovery/PHYSICAL_CAPTURE_REGION_KINEMATIC_LIMIT_POINTS";
import { PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS } from "../internal/physical-push-recovery/PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS";
import { PHYSICAL_CAPTURE_REGION_REACHABLE_REGION_CUTOFF_ANGLE } from "../internal/physical-push-recovery/PHYSICAL_CAPTURE_REGION_REACHABLE_REGION_CUTOFF_ANGLE";
import { physicalCaptureRegionReachable } from "../internal/physical-push-recovery/physicalCaptureRegionReachable";
import { preparePhysicalCaptureRegionCompute } from "../internal/physical-push-recovery/preparePhysicalCaptureRegionCompute";
import { preparePhysicalCaptureRegionComputeAt } from "../internal/physical-push-recovery/preparePhysicalCaptureRegionComputeAt";
import { preparePhysicalCaptureRegionRaw } from "../internal/physical-push-recovery/preparePhysicalCaptureRegionRaw";
import { preparePhysicalCaptureRegionRawAt } from "../internal/physical-push-recovery/preparePhysicalCaptureRegionRawAt";

/**
 * The capture region's reachable region and constants.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/captureRegion/OneStepCaptureRegionCalculator.java
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/captureRegion/CaptureRegionMathTools.java
 */
export namespace AutoMovieEnginePhysicalOneStepCaptureRegion {
  /**
   * Prepare a support foot's one-step capture region.
   *
   * Where a reachable landing contains the capture point after the swing
   * time left (Koolen et al. 2012, Part 2; IHMC 201903). In the sole's
   * frame, X forward and Y left:
   *
   * 1. The foot vertices the capture point sees are the extreme centres of
   *    pressure; a capture point inside the foot gives the reachable region.
   * 2. From each, `cop + (ξ - cop) e^(ωt)` and its ray outward meet a circle
   *    of `APPROXIMATION_MULTIPLIER` times the reach; seven circle points
   *    join the first ray to the last, clockwise.
   * 3. Their hull cut by the reachable region is the capture region; empty
   *    if they miss.
   *
   * @param prepared The support side, foot width and step range, metres.
   * @param prepared The support foot's side, the foot width, metres, and the
   *   kinematic step range, metres.
   * @returns From the clockwise outline, the reader of the region, clockwise,
   *   from the time left, capture point and `ω`.
   * @returns From the support foot's clockwise outline, the reader of the
   *   swing time left, seconds, the capture point and the pendulum's rate, per
   *   second: the capture region, clockwise; empty when there is none.
   */
  export function prepareCompute(
    prepared: IPrepareInput,
  ): (
    foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ) => (input: IInput) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return preparePhysicalCaptureRegionCompute(prepared);
  }

  /** Prepare one support, then read regions for several times of one point. */
  export function prepareComputeAt(
    prepared: IPrepareInput,
  ): (
    foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ) => (input: ICapture) => (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return preparePhysicalCaptureRegionComputeAt(prepared);
  }

  /** The support and the steps' range every region of it shares. */
  export interface IPrepareInput {
    /** The support foot's side. */
    support: "left" | "right";

    /** The foot's width, metres. */
    footWidth: number;

    /** The kinematic step range, metres. */
    range: number;
  }

  /** The swing timing and capture point a region is read from. */
  export interface IInput {
    /** The swing time left, seconds. */
    remaining: number;

    /** The capture point, metres. */
    capture: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The pendulum's natural rate, per second. */
    omega: number;
  }

  /** The capture point and pendulum rate shared by every trial duration. */
  export type ICapture = Pick<IInput, "capture" | "omega">;

  /** The reachable region's vertex count, its fan's plus one (l.27). */
  export const MAX_CAPTURE_REGION_POLYGON_POINTS: number = PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS;

  /** The circle points joining the kinematic extremes, plus one (l.28). */
  export const KINEMATIC_LIMIT_POINTS: number = PHYSICAL_CAPTURE_REGION_KINEMATIC_LIMIT_POINTS;

  /** The far circle's radius over the step range (l.126). */
  export const APPROXIMATION_MULTIPLIER: number = PHYSICAL_CAPTURE_REGION_APPROXIMATION_MULTIPLIER;

  /** The reachable fan's angle over pi (l.29). */
  export const REACHABLE_REGION_CUTOFF_ANGLE: number = PHYSICAL_CAPTURE_REGION_REACHABLE_REGION_CUTOFF_ANGLE;

  /**
   * Prepare the capture region before the reachable cut (l.165-218).
   *
   * The hull of each visible vertex's predicted point, its ray's far-circle
   * point, and the circle points between the first and last rays.
   *
   * @param range The step range for the far circle, metres.
   * @param range The step range, metres, for the far circle.
   * @returns The raw region reader; undefined for a capture point inside the
   *   support, empty when a ray misses the circle.
   * @returns From the support's clockwise outline, the reader of the swing time
   *   left, seconds, the capture point and the pendulum's rate, per second: the
   *   raw region; undefined when the capture point lies inside the support, so
   *   every reachable point captures; empty when a ray misses the circle.
   */
  export function prepareRaw(
    range: number,
  ): (
    foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ) => (
    input: IInput,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] | undefined {
    return preparePhysicalCaptureRegionRaw(range);
  }

  /** Prepare the visible support before a capture point's trial times. */
  export function prepareRawAt(
    range: number,
  ): (
    foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ) => (input: ICapture) => (
    remaining: number,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] | undefined {
    return preparePhysicalCaptureRegionRawAt(range);
  }

  /**
   * The region a swing foot can reach from a support foot (l.102-123).
   *
   * A fan of the step range over the cutoff angle times π toward the swing
   * side, kept half a foot width off the sole's X axis and closed there.
   *
   * @param support The support foot's side; the fan opens to the other.
   * @param footWidth The foot width, metres.
   * @param range The kinematic step range, metres.
   * @returns The region, clockwise, in the support sole's frame.
   */
  export function reachable(
    support: "left" | "right",
    footWidth: number,
    range: number,
  ): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return physicalCaptureRegionReachable(support, footWidth, range);
  }
}
