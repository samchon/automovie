import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalDisturbanceForm } from "./AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "./AutoMovieEnginePhysicalDisturbanceResponse";
import { AutoMovieEnginePhysicalFootstepAdjustor } from "./AutoMovieEnginePhysicalFootstepAdjustor";
import { AutoMovieEnginePhysicalIcpPlanner } from "./AutoMovieEnginePhysicalIcpPlanner";
import type {
  AutoMovieEnginePhysicalIcpPlannerTools,
} from "./AutoMovieEnginePhysicalIcpPlannerTools";
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";
import {
  AutoMovieEnginePhysicalPushRecovery,
} from "./AutoMovieEnginePhysicalPushRecovery";
import {
  AutoMovieEnginePhysicalSupportSpanContacts,
} from "./AutoMovieEnginePhysicalSupportSpanContacts";

/**
 * Where a disturbance response's swinging limb can step
 * (`preparePhysicalDisturbanceSpan`): the capture region it can reach, the
 * swing time it prefers, the footstep projected into the region, and the plan
 * to it.
 */
export namespace AutoMovieEnginePhysicalDisturbancePlacement {
  /**
   * The region a swinging limb can step into with a swing time left: the
   * remaining support's one-step capture region cut by the discs it can reach,
   * the maximum endpoint travel about its lift-off place
   * (`IAutoMoviePhysicalBalance.maximumStep`) and, with its leg known, the
   * leg's reach about its hip carried by the centre of mass
   * (`AutoMovieEnginePhysicalSupportSpanContacts.prepareCaptureRegion`).
   */
  export function prepareReachable(
    scope: Pick<AutoMovieEnginePhysicalDisturbanceResponse.IResponse, "input" | "omega">,
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): (state: AutoMovieEnginePhysicalDisturbanceForm.IState) =>
    (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    const reach: AutoMovieEnginePhysicalSupportSpanContacts.IReachAt<
      AutoMovieEnginePhysicalDisturbanceForm.IState
    >[] = [
      {
        center: AutoMovieEnginePhysicalDisturbanceForm.toLocal(
          swing.frame.origin,
        ),
        radius: scope.input.maximumStep,
      },
    ];
    const { leg } = swing;
    if (leg !== undefined && leg.length > leg.height)
      reach.push({
        center: ({ c }) => AutoMovieEnginePhysicalDisturbanceForm.toLocal(
          AutoMovieEnginePhysicalDisturbanceForm.add(c, leg.hip),
        ),
        radius: Math.sqrt(
          leg.length * leg.length - leg.height * leg.height,
        ),
      });
    const capture = AutoMovieEnginePhysicalSupportSpanContacts.prepareCaptureRegionAt(
      support,
      scope.omega,
      reach,
    );
    return (state) => capture(
      AutoMovieEnginePhysicalDisturbanceForm.toLocal(state.xi),
      state,
    );
  }

  /**
   * The swing time a recovery prefers: the time left, reduced by tenths of it
   * while the region is empty
   * (`AutoMovieEnginePhysicalPushRecovery.preferredSwingTime`,
   * `computePreferredSwingTimeForRecovering` l.197-220).
   */
  export function preferred(
    reachable: (
      remaining: number,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    remaining: number,
    swingTimes: readonly number[],
  ): AutoMovieEnginePhysicalPushRecovery.ISwingTime {
    return AutoMovieEnginePhysicalPushRecovery.selectSwingTime(
      remaining === AutoMovieEnginePhysicalDisturbanceForm.ZULU.swingTime
        ? swingTimes
        : AutoMovieEnginePhysicalPushRecovery.swingTimes(
            remaining,
            AutoMovieEnginePhysicalDisturbanceForm.ZULU.controlDt,
          ),
      reachable,
      (polygon) => AutoMovieEnginePhysicalPlanarPolygon.area(polygon) > 0,
    );
  }

  /**
   * The footstep projected into the region once per recovery, not while the
   * capture point's error is small nor within `MINIMUM_TIME_TO_REPLAN` of
   * touchdown (`AutoMovieEnginePhysicalPushRecovery.checkAndUpdate` l.231-281,
   * `AutoMovieEnginePhysicalFootstepAdjustor`).
   */
  export function preparePlace(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    reachable: (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): (
    from: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    remaining: number,
  ) => IPlaceResult {
    const { recovery }: AutoMovieEnginePhysicalDisturbanceResponse.IResponse =
      scope;
    const center = AutoMovieEnginePhysicalPlanarPolygon.centroid(support);
    return (
      from: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      remaining: number,
    ): IPlaceResult => {
      const { time: t, region: candidate } = preferred(
        reachable,
        remaining,
        scope.swingTimes,
      );
      const region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
        t > 0 ? (candidate ?? reachable(t)) : [];
      const kept: IPlaceResult = {
        target: from,
        viable: region.length > 0,
        adjusted: false,
        preferred: t,
        region,
        recovery,
      };
      if (
        region.length === 0 ||
        !recovery.large ||
        recovery.recovering ||
        remaining < AutoMovieEnginePhysicalPushRecovery.MINIMUM_TIME_TO_REPLAN
      )
        return kept;
      const adjusted: AutoMovieEnginePhysicalFootstepAdjustor.IResult =
        AutoMovieEnginePhysicalFootstepAdjustor.prepareAdjust({
          support: center,
          region,
        })({
          position: AutoMovieEnginePhysicalDisturbanceForm.toLocal(from),
          outline: AutoMovieEnginePhysicalPlanarPolygon.hull(
            AutoMovieEnginePhysicalDisturbanceForm.outline({ ...swing, frame: { ...swing.frame, origin: from } }).map(
              AutoMovieEnginePhysicalDisturbanceForm.toLocal,
            ),
          ),
        });
      if (!adjusted.adjusted) return kept;
      return {
        target: AutoMovieEnginePhysicalDisturbanceForm.toWorld(
          adjusted.position,
        ),
        viable: true,
        adjusted: true,
        preferred: t,
        region,
        recovery: { ...recovery, recovering: true },
      };
    };
  }

  /** The single-support plan from a time to a footstep. */
  export function preparePlan(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
    support: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  ): (
    target: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    duration: number,
  ) => AutoMovieEnginePhysicalIcpPlanner.ISinglePlan {
    const plan = AutoMovieEnginePhysicalIcpPlanner.prepareSingleSupport({
      support,
      omega: scope.omega,
    });
    return (
      target: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      duration: number,
    ): AutoMovieEnginePhysicalIcpPlanner.ISinglePlan => {
      const landing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot =
        {
          ...swing,
          frame: { origin: target, forward: swing.frame.forward },
        };
      return plan(landing, duration);
    };
  }

  /** The result of `preparePlace`'s reader. */
  export interface IPlaceResult {
    /** The footstep: the projected one, or `from` when it is kept. */
    target: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** Whether the reachable region is not empty. */
    viable: boolean;

    /** Whether the footstep was projected into the region this call. */
    adjusted: boolean;

    /** The preferred swing time, seconds; not positive when there is none. */
    preferred: number;

    /** The capture region at the preferred time before minimum-swing clamping. */
    region: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];

    /** The push recovery's state after it. */
    recovery: AutoMovieEnginePhysicalPushRecovery.IState;
  }
}
