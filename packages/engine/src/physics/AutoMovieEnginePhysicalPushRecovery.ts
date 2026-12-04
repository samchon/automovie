// Ported from IHMC Open Robotics Software, tag 201903_Stable (Apache-2.0):
// ihmc-common-walking-control-modules/src/main/java/us/ihmc/
// commonWalkingControlModules/captureRegion/PushRecoveryControlModule.java,
// constants l.29, l.96 and l.101, initializeParametersForDoubleSupportPushRecovery
// l.132-135, updateForDoubleSupport l.137-183, updateForSingleSupport
// l.185-195, computePreferredSwingTimeForRecovering l.197-220,
// checkAndUpdateFootstep l.231-281 and reset l.294-301.
import { AutoMovieEnginePhysicalFootstepAdjustor } from "./AutoMovieEnginePhysicalFootstepAdjustor";
import {
  AutoMovieEnginePhysicalGlitchFilter,
} from "./AutoMovieEnginePhysicalGlitchFilter";
import { AutoMovieEnginePhysicalOneStepCaptureRegion } from "./AutoMovieEnginePhysicalOneStepCaptureRegion";
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";

/**
 * IHMC's push recovery from 201903, the last release whose walking controller
 * steps out of double support on a push (`WalkingHighLevelHumanoidController`
 * l.390-410, `DoubSuppToSingSuppCond4DistRecov`): the decision to step and
 * which foot swings, and the footstep's placement in the one-step capture
 * region as the swing goes. Each operation takes the module's state and returns
 * the next; none writes its input.
 *
 * The rule's only input that names a body is a foot's side, so a body of more
 * than two feet reuses it over its contact polygon and its feet's centroids.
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

    /**
     * The capture point is back within reach of its plan, filtered over the
     * time of `SAFE_WINDOW` reference updates.
     */
    safe: AutoMovieEnginePhysicalGlitchFilter.IState;

    /** The capture point's error from its plan exceeds `ICP_ERROR_THRESHOLD`. */
    large: boolean;
  }

  /**
   * The capture point's error from its plan past which a push is a fall, metres
   * (l.96).
   */
  export const ICP_ERROR_THRESHOLD: number = 0.05;

  /**
   * The swing time left below which a footstep is not planned again, seconds
   * (l.29).
   */
  export const MINIMUM_TIME_TO_REPLAN: number = 0.1;

  /**
   * The reference controller's updates the capture point must stay back in for
   * the robot to be safe (l.101).
   */
  export const SAFE_WINDOW: number = 100;

  /**
   * A new module: not recovering, not safe (l.101, l.294-301).
   *
   * @returns The state.
   */
  export function initial(): IState {
    return {
      recovering: false,
      fall: false,
      safe: AutoMovieEnginePhysicalGlitchFilter.set(),
      large: false,
    };
  }

  /**
   * The double-support update (l.137-183): with the capture point outside the
   * support polygon and its error from the plan over the threshold, the foot
   * whose outline's centroid is nearer it stays and the other swings; otherwise
   * the robot counts toward safe.
   *
   * @param prepared This controller's period and the reference controller's,
   *   seconds, which keep the safe window's time
   *   (`AutoMovieEnginePhysicalGlitchFilter .ticks`).
   * @returns From the state, the capture point and its plan, the support
   *   polygon, clockwise, and each foot's centroid, all in one horizontal
   *   frame, a biped's two feet left first, which wins a tie (l.180), the next
   *   state and the foot to swing, the one other than the closest, if the robot
   *   is falling.
   */
  export function prepareDoubleSupport(
    prepared: IPeriods,
  ): (input: IDoubleSupportInput) => IDoubleSupportResult {
    const window: number = AutoMovieEnginePhysicalGlitchFilter.ticks(
      SAFE_WINDOW,
      prepared.period,
      prepared.dt,
    );
    return (input: IDoubleSupportInput): IDoubleSupportResult => {
      const large: boolean =
        Math.hypot(
          input.desired.x - input.capture.x,
          input.desired.y - input.capture.y,
        ) > ICP_ERROR_THRESHOLD;
      const inside = input.inside ??
        AutoMovieEnginePhysicalPlanarPolygon.prepareInside(input.support);
      const outside: boolean = !inside(input.capture);
      if (!outside || !large)
        return {
          state: {
            ...input.state,
            large,
            safe: AutoMovieEnginePhysicalGlitchFilter.advance({
              state: input.state.safe,
              value: true,
              window,
            }),
          },
        };

      // The closest foot to the capture point, the first of equals, stays
      // (l.169-182).
      let closest: IDoubleSupportClosest | undefined;
      for (let index: number = 0; index < input.feet.length; ++index) {
        const centroid: AutoMovieEnginePhysicalPlanarPolygon.IPoint =
          input.feet[index]!;
        const distance: number = Math.hypot(
          input.capture.x - centroid.x,
          input.capture.y - centroid.y,
        );
        if (!closest || distance < closest.distance)
          closest = { index, distance };
      }
      const swing: number | undefined =
        closest === undefined || input.feet.length < 2
          ? undefined
          : closest.index === 0
            ? 1
            : 0;
      return {
        state: {
          ...input.state,
          large,
          safe: AutoMovieEnginePhysicalGlitchFilter.set(false),
        },
        ...(swing !== undefined ? { swing } : {}),
      };
    };
  }

  /**
   * The single-support update (l.185-195): whether the capture point's error
   * from its plan exceeds the threshold.
   *
   * @param input The state, the capture point and its plan.
   * @returns The next state.
   */
  export function singleSupport(input: ISingleSupportInput): IState {
    return {
      ...input.state,
      large:
        Math.hypot(
          input.desired.x - input.capture.x,
          input.desired.y - input.capture.y,
        ) > ICP_ERROR_THRESHOLD,
    };
  }

  /** A recovery from double support begins (l.132-135). */
  export function fall(state: Readonly<IState>): IState {
    return { ...state, fall: true };
  }

  /** The module reset when its swing ends (l.294-301). */
  export function reset(state: Readonly<IState>): IState {
    return { ...state, recovering: false, fall: false };
  }

  /** This controller's update period and the reference controller's. */
  export interface IPeriods {
    /** This controller's update period, seconds. */
    dt: number;

    /**
     * The reference controller's update period, seconds, which keeps the safe
     * window's time.
     */
    period: number;
  }

  /**
   * The swing time a recovery prefers (l.197-220): the time left, reduced by
   * tenths of it while the one-step capture region is empty; the time left
   * itself when it is within one controller update.
   *
   * @param dt The controller's update period, seconds.
   * @param region The support's one-step capture region
   *   (`AutoMovieEnginePhysicalOneStepCaptureRegion.prepareCompute`).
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
    return (
      input: AutoMovieEnginePhysicalOneStepCaptureRegion.IInput,
    ): number => {
      return selectSwingTime(
        swingTimes(input.remaining, dt),
        (remaining) => region({ ...input, remaining }),
        (polygon) => polygon.length > 0,
      ).time;
    };
  }

  /**
   * The trial times in reference order, including the final value returned
   * if every trial fails. Within a control period there are no trials.
   */
  export function swingTimes(remaining: number, dt: number): number[] {
    if (remaining <= dt) return [remaining];
    const times: number[] = [];
    const step: number = remaining / 10;
    if (step === 0) return [remaining, remaining];
    let time: number = remaining;
    for (; time >= 0; time -= step) times.push(time);
    times.push(time);
    return times;
  }

  /**
   * Select a trial duration and retain the region that proved it viable.
   */
  export function selectSwingTime(
    times: readonly number[],
    region: (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    accepts: (region: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[]) => boolean,
  ): ISwingTime {
    for (let i: number = 0; i < times.length - 1; ++i) {
      const time: number = times[i]!;
      const polygon = region(time);
      if (accepts(polygon)) return { time, region: polygon };
    }
    return { time: times.at(-1)!, region: undefined };
  }

  /** A trial time and the region it qualified on, if it qualified. */
  export interface ISwingTime {
    time: number;
    region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] | undefined;
  }

  /**
   * The footstep checked against the one-step capture region and projected into
   * it once per recovery (l.231-281): not while the capture point's error is
   * small, which counts toward safe, nor within `MINIMUM_TIME_TO_REPLAN` of
   * touchdown, nor again once projected.
   *
   * @param periods The controller's update period and the reference
   *   controller's, seconds.
   * @param region The support foot's side, the foot width and the step range.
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
    const window: number = AutoMovieEnginePhysicalGlitchFilter.ticks(
      SAFE_WINDOW,
      periods.period,
      periods.dt,
    );
    const prepareFoot =
      AutoMovieEnginePhysicalOneStepCaptureRegion.prepareComputeAt(region);
    const defaultTimes: readonly number[] = swingTimes(1.0, periods.dt);
    return (foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[]) => {
      const at = prepareFoot(foot);
      const support: AutoMovieEnginePhysicalPlanarPolygon.IPoint =
        AutoMovieEnginePhysicalPlanarPolygon.centroid(foot);
      return (input: ICheckAndUpdateInput): ICheckAndUpdateResult => {
        const { capture, omega }: ICheckAndUpdateInput = input;
        const remaining: number = input.remaining ?? 1.0;
        const compute = at({ capture, omega });
        const preferred: ISwingTime = selectSwingTime(
          input.remaining === undefined
            ? defaultTimes
            : swingTimes(remaining, periods.dt),
          compute,
          (polygon) => polygon.length > 0,
        );
        const region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
          preferred.region ?? compute(preferred.time);
        function kept(state: IState): ICheckAndUpdateResult {
          return {
            state,
            position: { ...input.position },
            adjusted: false,
            region,
          };
        }
        if (!input.state.large)
          return kept({
            ...input.state,
            safe: AutoMovieEnginePhysicalGlitchFilter.advance({
              state: input.state.safe,
              value: true,
              window,
            }),
          });
        if (remaining < MINIMUM_TIME_TO_REPLAN) return kept({ ...input.state });
        if (input.state.recovering) return kept({ ...input.state });
        const adjusted: AutoMovieEnginePhysicalFootstepAdjustor.IResult =
          AutoMovieEnginePhysicalFootstepAdjustor.prepareAdjust({
            support,
            region,
          })({ position: input.position, outline: input.outline });
        if (!adjusted.adjusted) return kept({ ...input.state });
        return {
          state: {
            ...input.state,
            safe: AutoMovieEnginePhysicalGlitchFilter.set(false),
            recovering: true,
          },
          position: adjusted.position,
          adjusted: true,
          region,
        };
      };
    };
  }

  /** The result of `prepareDoubleSupport`'s update. */
  export interface IDoubleSupportResult {
    /** The module's next state. */
    state: IState;

    /**
     * The index of the foot to swing, the one other than the closest to the
     * capture point, when the robot is falling.
     */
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

    /**
     * Each foot's outline's centroid, a biped's two feet left first, which wins
     * a tie.
     */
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

    /**
     * The swing foot's outline placed at the footstep, in the support sole's
     * frame.
     */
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

    /**
     * The one-step capture region at the preferred swing time, in the support
     * sole's frame.
     */
    region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[];
  }

  interface IDoubleSupportClosest {
    index: number;
    distance: number;
  }
}
