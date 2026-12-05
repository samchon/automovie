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
  export const ICP_ERROR_THRESHOLD: number = 0.05;

  /** Swing time left below which no footstep is replanned, seconds (l.29). */
  export const MINIMUM_TIME_TO_REPLAN: number = 0.1;

  /** Reference updates the capture point must stay back for safety (l.101). */
  export const SAFE_WINDOW: number = 100;

  /**
   * Create a module, neither recovering nor safe (l.101, l.294-301).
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
   * Prepare the double-support update (l.137-183).
   *
   * With the capture point outside the support and its error over the
   * threshold, the foot nearest it stays and another swings; otherwise the
   * robot counts toward safe.
   *
   * @param prepared This controller's and the reference's periods, seconds.
   * @returns The update from the state, capture point, plan, clockwise support
   *   and foot centroids to the next state and the foot to swing, if falling.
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
   * Update in single support by whether the error passes the threshold.
   *
   * After l.185-195.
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
   * @returns The reader from the time left, capture point and pendulum rate;
   *   negative when no time gives a region, as the reference leaves it.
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
   * List the trial times in reference order, ending with the fallback.
   *
   * Within a control period there are no trials.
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
   * @returns From the support outline, the reader of the state, time left
   *   (one second when unknown), capture point, pendulum rate, footstep and
   *   placed outline, giving the next state, footstep, move flag and region.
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

  interface IDoubleSupportClosest {
    index: number;
    distance: number;
  }
}
