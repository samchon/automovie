import { preferredPhysicalDisturbancePlacement } from "../internal/physical-disturbance/preferredPhysicalDisturbancePlacement";
import { preparePhysicalDisturbancePlacementPlace } from "../internal/physical-disturbance/preparePhysicalDisturbancePlacementPlace";
import { preparePhysicalDisturbancePlacementPlan } from "../internal/physical-disturbance/preparePhysicalDisturbancePlacementPlan";
import { preparePhysicalDisturbancePlacementReachable } from "../internal/physical-disturbance/preparePhysicalDisturbancePlacementReachable";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalDisturbanceForm } from "./AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "./AutoMovieEnginePhysicalDisturbanceResponse";
import type { AutoMovieEnginePhysicalIcpPlanner } from "./AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalPushRecovery } from "./AutoMovieEnginePhysicalPushRecovery";

/**
 * Where a disturbance response's swinging limb can step.
 *
 * The reachable capture region, the preferred swing time, the footstep
 * projected into the region and the plan to it.
 */
export namespace AutoMovieEnginePhysicalDisturbancePlacement {
  /**
   * Read the region a swinging limb can step into with a swing time left.
   *
   * The remaining support's one-step capture region, cut by the
   * `maximumStep` disc about the lift-off place and, with the leg known, its
   * reach about the hip carried by the centre of mass.
   */
  export function prepareReachable(
    scope: Pick<AutoMovieEnginePhysicalDisturbanceResponse.IResponse, "input" | "omega">,
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): (state: AutoMovieEnginePhysicalDisturbanceForm.IState) =>
    (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return preparePhysicalDisturbancePlacementReachable(scope, swing, support);
  }

  /**
   * Read the swing time a recovery prefers.
   *
   * The time left, reduced by tenths while the region is empty
   * (`computePreferredSwingTimeForRecovering` l.197-220).
   */
  export function preferred(
    reachable: (
      remaining: number,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    remaining: number,
    swingTimes: readonly number[],
  ): AutoMovieEnginePhysicalPushRecovery.ISwingTime {
    return preferredPhysicalDisturbancePlacement(
      reachable,
      remaining,
      swingTimes,
    );
  }

  /**
   * Project the footstep into the region once per recovery.
   *
   * Not while the capture point's error is small nor within
   * `MINIMUM_TIME_TO_REPLAN` of touchdown (`checkAndUpdate` l.231-281).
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
    return preparePhysicalDisturbancePlacementPlace(
      scope,
      swing,
      support,
      reachable,
    );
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
    return preparePhysicalDisturbancePlacementPlan(scope, support, swing);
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
