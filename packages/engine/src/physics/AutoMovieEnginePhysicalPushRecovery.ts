
import type {
  AutoMovieEnginePhysicalGlitchFilter,
} from "./AutoMovieEnginePhysicalGlitchFilter";
import type { AutoMovieEnginePhysicalOneStepCaptureRegion } from "./AutoMovieEnginePhysicalOneStepCaptureRegion";
import type {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";
import { PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD } from "../internal/physical-push-recovery/PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD";
import { PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN } from "../internal/physical-push-recovery/PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN";
import { PHYSICAL_PUSH_RECOVERY_SAFE_WINDOW } from "../internal/physical-push-recovery/PHYSICAL_PUSH_RECOVERY_SAFE_WINDOW";
import { physicalPushRecoveryFall } from "../internal/physical-push-recovery/physicalPushRecoveryFall";
import { physicalPushRecoveryInitial } from "../internal/physical-push-recovery/physicalPushRecoveryInitial";
import { physicalPushRecoveryReset } from "../internal/physical-push-recovery/physicalPushRecoveryReset";
import { physicalPushRecoverySelectSwingTime } from "../internal/physical-push-recovery/physicalPushRecoverySelectSwingTime";
import { physicalPushRecoverySingleSupport } from "../internal/physical-push-recovery/physicalPushRecoverySingleSupport";
import { physicalPushRecoverySwingTimes } from "../internal/physical-push-recovery/physicalPushRecoverySwingTimes";
import { preparePhysicalPushRecoveryCheckAndUpdate } from "../internal/physical-push-recovery/preparePhysicalPushRecoveryCheckAndUpdate";
import { preparePhysicalPushRecoveryDoubleSupport } from "../internal/physical-push-recovery/preparePhysicalPushRecoveryDoubleSupport";
import { preparePhysicalPushRecoveryPreferredSwingTime } from "../internal/physical-push-recovery/preparePhysicalPushRecoveryPreferredSwingTime";

/**
 * IHMC 201903's push recovery: when to step out and where to land.
 *
 * The last release that steps out of double support on a push decides which
 * foot swings and places the footstep in the one-step capture region. Each
 * operation returns the next state without writing its input. Only a foot's
 * side names a body, so more than two feet reuse the rule.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/captureRegion/PushRecoveryControlModule.java
 */
export namespace AutoMovieEnginePhysicalPushRecovery {
  /** The module's state across controller updates. */
  export interface IState {
    /** A footstep has been projected into the capture region this swing. */
    recovering: boolean;

    /** The swing is a recovery from a fall out of double support. */
    fall: boolean;

    /** The capture point is back near its plan over `SAFE_WINDOW` updates. */
    safe: AutoMovieEnginePhysicalGlitchFilter.IState;

    /** The capture point's error from its plan exceeds `ICP_ERROR_THRESHOLD`. */
    large: boolean;
  }

  /** The capture-point error past which a push is a fall, metres (l.96). */
  export const ICP_ERROR_THRESHOLD: number = PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD;

  /** Swing time left below which no footstep is replanned, seconds (l.29). */
  export const MINIMUM_TIME_TO_REPLAN: number = PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN;

  /** Reference updates the capture point must stay back for safety (l.101). */
  export const SAFE_WINDOW: number = PHYSICAL_PUSH_RECOVERY_SAFE_WINDOW;

  /**
   * Create a module, neither recovering nor safe (l.101, l.294-301).
   *
   * @returns The state.
   */
  export function initial(): IState {
    return physicalPushRecoveryInitial();
  }

  /**
   * Prepare the double-support update (l.137-183).
   *
   * With the capture point outside the support and its error over the
   * threshold, the foot nearest it stays and another swings; otherwise the
   * robot counts toward safe.
   *
   * @param prepared This controller's and the reference's periods, seconds.
   * @param prepared This controller's period and the reference controller's,
   *   seconds, which keep the safe window's time
   *   (`AutoMovieEnginePhysicalGlitchFilter .ticks`).
   * @returns The update from the state, capture point, plan, clockwise support
   *   and foot centroids to the next state and the foot to swing, if falling.
   * @returns From the state, the capture point and its plan, the support
   *   polygon, clockwise, and each foot's centroid, all in one horizontal
   *   frame, a biped's two feet left first, which wins a tie (l.180), the next
   *   state and the foot to swing, the one other than the closest, if the robot
   *   is falling.
   */
  export function prepareDoubleSupport(
    prepared: IPeriods,
  ): (input: IDoubleSupportInput) => IDoubleSupportResult {
    return preparePhysicalPushRecoveryDoubleSupport(prepared);
  }

  /**
   * Update in single support by whether the error passes the threshold.
   *
   * After l.185-195.
   *
   * @param input The state, the capture point and its plan.
   * @returns The next state.
   */
  export function singleSupport(input: ISingleSupportInput): IState {
    return physicalPushRecoverySingleSupport(input);
  }

  /** A recovery from double support begins (l.132-135). */
  export function fall(state: Readonly<IState>): IState {
    return physicalPushRecoveryFall(state);
  }

  /** The module reset when its swing ends (l.294-301). */
  export function reset(state: Readonly<IState>): IState {
    return physicalPushRecoveryReset(state);
  }

  /** This controller's update period and the reference controller's. */
  export interface IPeriods {
    /** This controller's update period, seconds. */
    dt: number;

    /** The reference controller's period, seconds, timing the safe window. */
    period: number;
  }

  /**
   * Prepare the swing time a recovery prefers (l.197-220).
   *
   * The time left, reduced by tenths while the capture region is empty; the
   * time left itself within one update.
   *
   * @param dt The controller's update period, seconds.
   * @param region The support's one-step capture region.
   * @param region The support's one-step capture region
   *   (`AutoMovieEnginePhysicalOneStepCaptureRegion.prepareCompute`).
   * @returns The reader from the time left, capture point and pendulum rate;
   *   negative when no time gives a region, as the reference leaves it.
   * @returns The reader of the preferred time, seconds, from the swing time
   *   left, the capture point and the pendulum's rate; negative when no time
   *   gives a region, as the reference's loop leaves it.
   */
  export function preparePreferredSwingTime(
    dt: number,
    region: (
      input: AutoMovieEnginePhysicalOneStepCaptureRegion.IInput,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): (input: AutoMovieEnginePhysicalOneStepCaptureRegion.IInput) => number {
    return preparePhysicalPushRecoveryPreferredSwingTime(dt, region);
  }

  /**
   * List the trial times in reference order, ending with the fallback.
   *
   * Within a control period there are no trials.
   */
  export function swingTimes(remaining: number, dt: number): number[] {
    return physicalPushRecoverySwingTimes(remaining, dt);
  }

  /**
   * Select a trial duration and retain the region that proved it viable.
   */
  export function selectSwingTime(
    times: readonly number[],
    region: (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    accepts: (region: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[]) => boolean,
  ): ISwingTime {
    return physicalPushRecoverySelectSwingTime(times, region, accepts);
  }

  /** A trial time and the region it qualified on, if it qualified. */
  export interface ISwingTime {
    /** The selected trial time, or the fallback when none qualified. */
    time: number;

    /** The region `time` qualified on, or undefined for the fallback. */
    region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] | undefined;
  }

  /**
   * Prepare the footstep's projection into the capture region (l.231-281).
   *
   * Once per recovery; not while the error is small, nor within
   * `MINIMUM_TIME_TO_REPLAN` of touchdown. All points are in the support
   * sole's frame.
   *
   * @param periods This controller's and the reference's periods, seconds.
   * @param region The support foot's side, the foot width and the step range.
   * @param periods The controller's update period and the reference
   *   controller's, seconds.
   * @returns From the support outline, the reader of the state, time left
   *   (one second when unknown), capture point, pendulum rate, footstep and
   *   placed outline, giving the next state, footstep, move flag and region.
   * @returns From the support foot's clockwise outline in its sole's frame, the
   *   reader of the next state, the footstep's position, whether it moved, and
   *   the capture region at the preferred swing time: from the state, the swing
   *   time left, seconds, one second when unknown (l.239-240), the capture
   *   point, the pendulum's rate, the footstep's position and the swing foot's
   *   outline placed at it, in the support sole's frame.
   */
  export function prepareCheckAndUpdate(
    periods: IPeriods,
    region: AutoMovieEnginePhysicalOneStepCaptureRegion.IPrepareInput,
  ): (
    foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ) => (input: ICheckAndUpdateInput) => ICheckAndUpdateResult {
    return preparePhysicalPushRecoveryCheckAndUpdate(periods, region);
  }

  /** The result of `prepareDoubleSupport`'s update. */
  export interface IDoubleSupportResult {
    /** The module's next state. */
    state: IState;

    /** The foot to swing, other than the closest, when falling. */
    swing?: number;
  }

  /** The input of `prepareDoubleSupport`'s update. */
  export interface IDoubleSupportInput {
    /** The module's state. */
    state: Readonly<IState>;

    /** The capture point, in the input's horizontal frame. */
    capture: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The capture point's plan, in the same frame. */
    desired: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The support polygon, clockwise, in the same frame. */
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];

    /** The polygon's prepared containment test, when the stance is fixed. */
    inside?(point: AutoMovieEnginePhysicalPlanarPolygon.IPoint): boolean;

    /** Each foot's outline centroid; a biped's left first, winning ties. */
    feet: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];
  }

  /** The `input` argument of `singleSupport`. */
  export interface ISingleSupportInput {
    /** The module's state. */
    state: Readonly<IState>;

    /** The capture point, in one horizontal frame with its plan. */
    capture: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The capture point's plan, in the same frame. */
    desired: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
  }

  /** The input of `prepareCheckAndUpdate`'s reader. */
  export interface ICheckAndUpdateInput {
    /** The module's state. */
    state: Readonly<IState>;

    /** The swing time left, seconds; one second when absent, as unknown. */
    remaining?: number;

    /** The capture point in the support sole's frame. */
    capture: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The pendulum's rate, per second. */
    omega: number;

    /** The footstep's position, in the support sole's frame. */
    position: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The swing foot's outline placed at the footstep, support sole frame. */
    outline: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];
  }

  /** The result of `prepareCheckAndUpdate`'s reader. */
  export interface ICheckAndUpdateResult {
    /** The module's next state. */
    state: IState;

    /** The footstep's position, in the support sole's frame. */
    position: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** Whether the footstep was moved into the capture region. */
    adjusted: boolean;

    /** The capture region at the preferred swing time, support sole frame. */
    region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[];
  }
}
