import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalDisturbanceForm } from "./AutoMovieEnginePhysicalDisturbanceForm";
import { AutoMovieEnginePhysicalDisturbanceResponse } from "./AutoMovieEnginePhysicalDisturbanceResponse";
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
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
    stance: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  ): (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    const reach: AutoMovieEnginePhysicalSupportSpanContacts.IReach[] = [
      { center: AutoMovieEnginePhysicalDisturbanceForm.toLocal(swing.frame.origin), radius: scope.input.maximumStep },
    ];
    if (swing.leg && swing.leg.length > swing.leg.height)
      reach.push({
        center: AutoMovieEnginePhysicalDisturbanceForm.toLocal(AutoMovieEnginePhysicalDisturbanceForm.add(scope.state.c, swing.leg.hip)),
        radius: Math.sqrt(
          swing.leg.length * swing.leg.length -
            swing.leg.height * swing.leg.height,
        ),
      });
    return AutoMovieEnginePhysicalSupportSpanContacts.prepareCaptureRegion({
      polygon: AutoMovieEnginePhysicalDisturbanceResponse.supportOf(stance),
      capture: AutoMovieEnginePhysicalDisturbanceForm.toLocal(scope.state.xi),
      omega: scope.omega,
      reach,
    });
  }

  /**
   * The swing time a recovery prefers: the time left, reduced by tenths of it
   * while the region is empty
   * (`AutoMovieEnginePhysicalPushRecovery.preferredSwingTime`,
   * `computePreferredSwingTimeForRecovering` l.197-220).
   */
  export function preparePreferred(
    reachable: (
      remaining: number,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): (remaining: number) => number {
    return (remaining: number): number => {
      if (remaining <= AutoMovieEnginePhysicalDisturbanceForm.ZULU.controlDt) return remaining;
      const step: number = remaining / 10;
      let t: number = remaining;
      for (; t >= 0; t -= step)
        if (AutoMovieEnginePhysicalPlanarPolygon.area(reachable(t)) > 0) break;
      return t;
    };
  }

  /**
   * The footstep projected into the region once per recovery, not while the
   * capture point's error is small nor within `MINIMUM_TIME_TO_REPLAN` of
   * touchdown (`AutoMovieEnginePhysicalPushRecovery.checkAndUpdate` l.231-281,
   * `AutoMovieEnginePhysicalFootstepAdjustor`).
   */
  export function preparePlace(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
    stance: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  ): (
    from: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    remaining: number,
  ) => IPlaceResult {
    const { recovery }: AutoMovieEnginePhysicalDisturbanceResponse.IResponse =
      scope;
    const reachable: (
      remaining: number,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = prepareReachable(
      scope,
      stance,
      swing,
    );
    const preferred: (remaining: number) => number =
      preparePreferred(reachable);
    return (
      from: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      remaining: number,
    ): IPlaceResult => {
      const t: number = preferred(remaining);
      const region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
        t > 0 ? reachable(t) : [];
      const kept: IPlaceResult = {
        target: from,
        viable: region.length > 0,
        adjusted: false,
        preferred: t,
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
          support: AutoMovieEnginePhysicalPlanarPolygon.centroid(AutoMovieEnginePhysicalDisturbanceResponse.supportOf(stance)),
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
        target: AutoMovieEnginePhysicalDisturbanceForm.toWorld(adjusted.position),
        viable: true,
        adjusted: true,
        preferred: t,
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
    const { omega }: AutoMovieEnginePhysicalDisturbanceResponse.IResponse =
      scope;
    return (
      target: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      duration: number,
    ): AutoMovieEnginePhysicalIcpPlanner.ISinglePlan => {
      const landing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot =
        {
          ...swing,
          frame: { origin: target, forward: swing.frame.forward },
        };
      return AutoMovieEnginePhysicalIcpPlanner.singleSupport({
        support,
        footstep: landing,
        omega,
        parameters: { swing: duration },
      });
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

    /** The push recovery's state after it. */
    recovery: AutoMovieEnginePhysicalPushRecovery.IState;
  }
}

/*
 * The closed forms a placement reads.
 */
