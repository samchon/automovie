import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalDisturbanceForm } from "./AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "./AutoMovieEnginePhysicalDisturbanceResponse";
import { AutoMovieEnginePhysicalFootstepAdjustor } from "./AutoMovieEnginePhysicalFootstepAdjustor";
import { AutoMovieEnginePhysicalIcpPlanner } from "./AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalIcpPlannerTools as Tools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import { AutoMovieEnginePhysicalPlanarPolygon as Polygon } from "./AutoMovieEnginePhysicalPlanarPolygon";
import { AutoMovieEnginePhysicalPushRecovery as Recovery } from "./AutoMovieEnginePhysicalPushRecovery";
import { AutoMovieEnginePhysicalSupportSpanContacts as Contacts } from "./AutoMovieEnginePhysicalSupportSpanContacts";
import { disturbanceSupport } from "./internal/disturbanceSupport";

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
   * (`AutoMovieEnginePhysicalSupportSpanContacts.captureRegion`).
   */
  export function reachable(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
    stance: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    remaining: number,
  ): Polygon.IPoint[] {
    const reach: Contacts.IReach[] = [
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
    return Contacts.captureRegion({
      polygon: disturbanceSupport(stance),
      capture: AutoMovieEnginePhysicalDisturbanceForm.toLocal(scope.state.xi),
      omega: scope.omega,
      remaining,
      reach,
    });
  }

  /**
   * The swing time a recovery prefers: the time left, reduced by tenths of it
   * while the region is empty
   * (`AutoMovieEnginePhysicalPushRecovery.preferredSwingTime`,
   * `computePreferredSwingTimeForRecovering` l.197-220).
   */
  export function preferred(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
    stance: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    remaining: number,
  ): number {
    if (remaining <= AutoMovieEnginePhysicalDisturbanceForm.ZULU.controlDt) return remaining;
    let time: number = remaining;
    for (; time >= 0; time -= remaining / 10)
      if (Polygon.area(reachable(scope, stance, swing, time)) > 0) break;
    return time;
  }

  /**
   * The footstep projected into the region once per recovery, not while the
   * capture point's error is small nor within `MINIMUM_TIME_TO_REPLAN` of
   * touchdown (`AutoMovieEnginePhysicalPushRecovery.checkAndUpdate` l.231-281,
   * `AutoMovieEnginePhysicalFootstepAdjustor`).
   */
  export function place(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
    stance: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    from: Tools.IFloor,
    remaining: number,
  ): IPlaceResult {
    const time: number = preferred(scope, stance, swing, remaining);
    const region: Polygon.IPoint[] =
      time > 0 ? reachable(scope, stance, swing, time) : [];
    const kept = {
      target: from,
      viable: region.length > 0,
      adjusted: false,
      preferred: time,
    };
    if (
      region.length === 0 ||
      !scope.recovery.large ||
      scope.recovery.recovering ||
      remaining < Recovery.MINIMUM_TIME_TO_REPLAN
    )
      return kept;
    const adjusted: AutoMovieEnginePhysicalFootstepAdjustor.IResult =
      AutoMovieEnginePhysicalFootstepAdjustor.adjust({
        position: AutoMovieEnginePhysicalDisturbanceForm.toLocal(from),
        outline: Polygon.hull(
          AutoMovieEnginePhysicalDisturbanceForm.outline({ ...swing, frame: { ...swing.frame, origin: from } }).map(
            AutoMovieEnginePhysicalDisturbanceForm.toLocal,
          ),
        ),
        support: Polygon.centroid(disturbanceSupport(stance)),
        region,
      });
    if (!adjusted.adjusted) return kept;
    scope.recovery = { ...scope.recovery, recovering: true };
    return {
      target: AutoMovieEnginePhysicalDisturbanceForm.toWorld(adjusted.position),
      viable: true,
      adjusted: true,
      preferred: time,
    };
  }

  /** The single-support plan from a time to a footstep. */
  export function plan(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
    support: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    target: Tools.IFloor,
    duration: number,
  ): AutoMovieEnginePhysicalIcpPlanner.ISinglePlan {
    const landing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot =
      {
        ...swing,
        frame: { origin: target, forward: swing.frame.forward },
      };
    return AutoMovieEnginePhysicalIcpPlanner.singleSupport({
      support,
      footstep: landing,
      omega: scope.omega,
      parameters: { swing: duration },
    });
  }

  /** The result of `place`. */
  export interface IPlaceResult {
    /** The footstep: the projected one, or `from` when it is kept. */
    target: Tools.IFloor;

    /** Whether the reachable region is not empty. */
    viable: boolean;

    /** Whether the footstep was projected into the region this call. */
    adjusted: boolean;

    /** The preferred swing time, seconds; not positive when there is none. */
    preferred: number;
  }
}

/*
 * The closed forms a placement reads.
 */
