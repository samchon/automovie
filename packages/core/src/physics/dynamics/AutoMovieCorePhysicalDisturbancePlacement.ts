import { preferredPhysicalDisturbancePlacement } from "../../internal/physical-disturbance/preferredPhysicalDisturbancePlacement";
import { preparePhysicalDisturbancePlacementPlace } from "../../internal/physical-disturbance/preparePhysicalDisturbancePlacementPlace";
import { preparePhysicalDisturbancePlacementPlan } from "../../internal/physical-disturbance/preparePhysicalDisturbancePlacementPlan";
import { preparePhysicalDisturbancePlacementReachable } from "../../internal/physical-disturbance/preparePhysicalDisturbancePlacementReachable";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlanner } from "../solver/AutoMovieCorePhysicalIcpPlanner";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../solver/AutoMovieCorePhysicalIcpPlannerTools";
import type { AutoMovieCorePhysicalBalanceTypes } from "./AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalDisturbanceForm } from "./AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "./AutoMovieCorePhysicalDisturbanceResponse";
import type { AutoMovieCorePhysicalPushRecovery } from "./AutoMovieCorePhysicalPushRecovery";

/**
 * Where a disturbance response's swinging limb can step.
 *
 * The reachable capture region, the preferred swing time, the footstep
 * projected into the region and the plan to it.
 */
export namespace AutoMovieCorePhysicalDisturbancePlacement {
  /**
   * Read the region a swinging limb can step into with a swing time left.
   *
   * The remaining support's one-step capture region, cut by the
   * `maximumStep` disc about the lift-off place and, with the leg known, its
   * reach about the hip carried by the centre of mass. A two-footed body
   * on one `stance` sole also keeps to that sole's swing side
   * (`OneStepCaptureRegionCalculator` l.102-121), so no step crosses it.
   */
  export function prepareReachable(
    scope: Pick<AutoMovieCorePhysicalDisturbanceResponse.IResponse, "input" | "omega">,
    swing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    support: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
    stance: readonly AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] = [],
  ): (state: AutoMovieCorePhysicalDisturbanceForm.IState) =>
    (remaining: number) => AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
    return preparePhysicalDisturbancePlacementReachable(
      scope,
      swing,
      support,
      stance,
    );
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
    ) => AutoMovieCorePhysicalPlanarPolygon.IPoint[],
    remaining: number,
    swingTimes: readonly number[],
  ): AutoMovieCorePhysicalPushRecovery.ISwingTime {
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
    scope: AutoMovieCorePhysicalDisturbanceResponse.IResponse,
    swing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    support: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
    reachable: (
      remaining: number,
    ) => AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  ): (
    from: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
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
    scope: AutoMovieCorePhysicalDisturbanceResponse.IResponse,
    support: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    swing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  ): (
    target: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
    duration: number,
  ) => AutoMovieCorePhysicalIcpPlanner.ISinglePlan {
    return preparePhysicalDisturbancePlacementPlan(scope, support, swing);
  }

  /** The result of `preparePlace`'s reader. */
  export interface IPlaceResult {
    /** The footstep: the projected one, or `from` when it is kept. */
    target: AutoMovieCorePhysicalIcpPlannerTools.IFloor;

    /** Whether the reachable region is not empty. */
    viable: boolean;

    /** Whether the footstep was projected into the region this call. */
    adjusted: boolean;

    /** The preferred swing time, seconds; not positive when there is none. */
    preferred: number;

    /** The capture region at the preferred time before minimum-swing clamping. */
    region: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[];

    /** The push recovery's state after it. */
    recovery: AutoMovieCorePhysicalPushRecovery.IState;
  }
}
