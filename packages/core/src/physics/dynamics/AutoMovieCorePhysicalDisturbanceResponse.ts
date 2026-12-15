import { attemptPhysicalDisturbanceResponse } from "../../internal/physical-disturbance/attemptPhysicalDisturbanceResponse";
import { choosePhysicalDisturbanceResponse } from "../../internal/physical-disturbance/choosePhysicalDisturbanceResponse";
import { createPhysicalDisturbanceResponse } from "../../internal/physical-disturbance/createPhysicalDisturbanceResponse";
import { mergePhysicalDisturbanceResponse } from "../../internal/physical-disturbance/mergePhysicalDisturbanceResponse";
import { plantedPhysicalDisturbanceResponse } from "../../internal/physical-disturbance/plantedPhysicalDisturbanceResponse";
import type { preparePhysicalDisturbancePlacementPlan } from "../../internal/physical-disturbance/preparePhysicalDisturbancePlacementPlan";
import type { preparePhysicalDisturbancePlacementReachable } from "../../internal/physical-disturbance/preparePhysicalDisturbancePlacementReachable";
import { preparePhysicalDisturbanceResponsePair } from "../../internal/physical-disturbance/preparePhysicalDisturbanceResponsePair";
import { preparePhysicalDisturbanceResponseSupport } from "../../internal/physical-disturbance/preparePhysicalDisturbanceResponseSupport";
import { solesPhysicalDisturbanceResponse } from "../../internal/physical-disturbance/solesPhysicalDisturbanceResponse";
import { supportPhysicalDisturbanceResponseOf } from "../../internal/physical-disturbance/supportPhysicalDisturbanceResponseOf";
import { targetPhysicalDisturbanceResponse } from "../../internal/physical-disturbance/targetPhysicalDisturbanceResponse";
import { testPhysicalDisturbanceResponse } from "../../internal/physical-disturbance/testPhysicalDisturbanceResponse";
import { withPhysicalDisturbanceResponseReference } from "../../internal/physical-disturbance/withPhysicalDisturbanceResponseReference";
import type { AutoMovieCorePhysicalBalanceTypes } from "./AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalDisturbanceFollow } from "./AutoMovieCorePhysicalDisturbanceFollow";
import type { AutoMovieCorePhysicalDisturbanceForm } from "./AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlanner } from "../solver/AutoMovieCorePhysicalIcpPlanner";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../solver/AutoMovieCorePhysicalIcpPlannerTools";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalPushRecovery } from "./AutoMovieCorePhysicalPushRecovery";
import type { AutoMovieCorePhysicalSupportSpanContacts } from "../contact/AutoMovieCorePhysicalSupportSpanContacts";

/**
 * A disturbance response while it is laid.
 *
 * The state every branch point reads and moves, and their shared support,
 * step and placement rules.
 */
export namespace AutoMovieCorePhysicalDisturbanceResponse {
  /** The step a single-support plan rides on. */
  export interface IStep {
    /** The stance's planted limbs merged into one support (`merge`). */
    support: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The stance's planted limbs. */
    stance: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[];

    /** The stance's planted limbs' places in `IResponse.placed`. */
    planted: number[];

    /** The swinging limb. */
    swing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The swinging limb's place in `IResponse.placed`. */
    limb: number;

    /** The footstep, a world floor point. */
    target: AutoMovieCorePhysicalIcpPlannerTools.IFloor;

    /** The active swing in the action clock. */
    flight: AutoMovieCorePhysicalDisturbanceFollow.ISwing;

    /** The touchdown, local seconds. */
    touchdown: number;

    /** The single-support plan to the footstep. */
    plan: AutoMovieCorePhysicalIcpPlanner.ISinglePlan;

    /** Plan again on this step's fixed support if a push changes its landing. */
    planAt: ReturnType<typeof preparePhysicalDisturbancePlacementPlan>;

    /** Read the same stance's reach from a new centre and capture point. */
    reachable: ReturnType<typeof preparePhysicalDisturbancePlacementReachable>;

    /** Whether the footstep lies in the capture region. */
    viable: boolean;
  }

  /** The response being laid: its constants, its record and its state. */
  export interface IResponse {
    /** The state just after the first push and the pushes after it. */
    input: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanInput;

    /** The pendulum's rate, per second. */
    omega: number;

    /** The first push, local seconds. */
    t0: number;

    /** The authored capture point and its rate. */
    authored: AutoMovieCorePhysicalIcpPlannerTools.IState;

    /** The closed-form pieces laid so far. */
    pieces: AutoMovieCorePhysicalDisturbanceFollow.IPreparedPiece[];

    /** The branch points passed so far. */
    branches: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanBranch[];

    /** The pushes still to come, in time order. */
    pushes: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanPush[];

    /** The policy's reaction time, seconds. */
    reaction: number;

    /** The transfer to standing's exit error, metres. */
    tolerance: number;

    /** The ICP controller's across gain. */
    across: number;

    /** The push recovery's double-support update. */
    doubleSupport: (
      input: AutoMovieCorePhysicalPushRecovery.IDoubleSupportInput,
    ) => AutoMovieCorePhysicalPushRecovery.IDoubleSupportResult;

    /** Nominal swing trial times, in policy order. */
    swingTimes: readonly number[];

    /** Geometry of the currently planted limbs. */
    support: IPreparedSupport;

    /** The plan and support already bound to an interval solver. */
    motion: AutoMovieCorePhysicalDisturbanceFollow.IPreparedFollow;

    /** Where each foot stands. */
    placed: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[];

    /** Each swing's cubic. */
    swings: AutoMovieCorePhysicalDisturbanceFollow.ISwing[];

    /** Which limbs stand on the floor from when. */
    contacts: IResponseContact[];

    /**
     * The two sides a plan rides on after a step, in lateral order.
     *
     * The stance, its planted limbs merged (`merge`), and the stepping limb.
     */
    pair: IResponsePair | undefined;

    /** The capture point and centre of mass now. */
    state: AutoMovieCorePhysicalDisturbanceForm.IState;

    /** Now, local seconds. */
    t: number;

    /** The phase now. */
    mode: AutoMovieCorePhysicalDisturbanceForm.IPiece["phase"];

    /** When the capture point left the support, if it has. */
    outside: number | undefined;

    /** The push recovery's state. */
    recovery: AutoMovieCorePhysicalPushRecovery.IState;

    /** The step a fall triggers: when, and which limb swings. */
    trigger: IResponseTrigger | undefined;

    /** The step being taken. */
    step: IStep | undefined;

    /** The transfer to standing's plan and its exit. */
    hold: IResponseHold | undefined;

    /** The standing cubic's end, local seconds. */
    standingEnd: number | undefined;

    /** The last footstep laid. */
    footstep: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanResult["footstep"];

    /** When the response fell, if it did. */
    fallen: number | undefined;
  }

  /** The transfer to standing: its plan and when it ends. */
  export interface IResponseHold {
    /** When the transfer ends, local seconds. */
    done: number;

    /**
     * Whether the capture-point error was checked at the transfer's end.
     *
     * The check extends the transfer once by the error's decay time.
     */
    checked: boolean;
  }

  /** The step a fall triggers. */
  export interface IResponseTrigger {
    /** When the step starts, local seconds. */
    time: number;

    /** The swinging limb's place in `IResponse.placed`. */
    swing: number;
  }

  /** The two sides a plan rides on after a step, by lateral order. */
  export interface IResponsePair {
    /** The left side's foot. */
    left: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The right side's foot. */
    right: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The final pivot where this pair stands at rest. */
    target: AutoMovieCorePhysicalIcpPlannerTools.IState;
  }

  /**
   * Start the response at the first push.
   *
   * The state just after it, feet planted as authored, and the authored
   * capture point at rest as the plan.
   *
   * @param input The state just after the first push and the pushes after it.
   * @returns The response before its first branch point's test.
   */
  export function create(
    input: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanInput,
  ): IResponse {
    return createPhysicalDisturbanceResponse(input);
  }

  /** Bind the plan to the prepared geometry of its current stance. */
  export function withReference(
    scope: IResponse,
    reference: AutoMovieCorePhysicalDisturbanceForm.IReference,
  ): IResponse {
    return withPhysicalDisturbanceResponseReference(scope, reference);
  }

  /** The outlines, hull and centroids laid at a contact change. */
  export function prepareSupport(
    feet: readonly AutoMovieCorePhysicalDisturbanceForm.Foot[],
    omega: number,
  ): IPreparedSupport {
    return preparePhysicalDisturbanceResponseSupport(feet, omega);
  }

  /** Fixed geometry until the next contact change. */
  export interface IPreparedSupport {
    /** The convex hull of every foot's outline. */
    polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[];

    /** Each foot's outline, in the feet's order. */
    outlines: readonly AutoMovieCorePhysicalSupportSpanContacts.IContact[];

    /** Whether a floor point lies inside `polygon`. */
    inside(point: AutoMovieCorePhysicalPlanarPolygon.IPoint): boolean;

    /** Each foot's centroid; the hull's centroid for a single foot. */
    centers: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[];

    /** Bind a reference to this support. */
    follow(reference: AutoMovieCorePhysicalDisturbanceForm.IReference):
      AutoMovieCorePhysicalDisturbanceFollow.IPreparedFollow;
  }

  /** The limbs planted now. */
  export function planted(
    scope: IResponse,
  ): AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] {
    return plantedPhysicalDisturbanceResponse(scope);
  }

  /** The support the feet's outlines span. */
  export function supportOf(
    feet: readonly AutoMovieCorePhysicalDisturbanceForm.Foot[],
  ): AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
    return supportPhysicalDisturbanceResponseOf(feet);
  }

  /**
   * Merge the planted limbs into one foot while a limb swings.
   *
   * Their outline's hull in a frame at its centroid, facing as the swinging
   * limb, on its opposite side; a single limb is itself.
   */
  export function merge(
    stance: readonly AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
    swing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    hull: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  ): AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot {
    return mergePhysicalDisturbanceResponse(stance, swing, hull);
  }

  /**
   * Choose the swinging limb among the planted ones.
   *
   * From farthest to nearest the capture point, the last of equals first, as
   * push recovery swings the far limb (l.169-182): the first whose sole holds
   * its trial's capture point at touchdown; else the first that captures;
   * else the farthest.
   */
  export function choose(
    scope: IResponse,
    feet: readonly AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
  ): number {
    return choosePhysicalDisturbanceResponse(scope, feet);
  }

  /**
   * Lay one candidate's step once in closed form.
   *
   * Its preferred swing time and region (l.197-220), its footstep projected
   * into the region, the single-support response, and whether its sole holds
   * the touchdown capture point there, the swing's own check (l.136-163).
   */
  export function attempt(
    scope: IResponse,
    stance: readonly AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
    swing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  ): IAttemptResult {
    return attemptPhysicalDisturbanceResponse(scope, stance, swing);
  }

  /** The soles of the pair a plan rides on after a step. */
  export function soles(
    scope: IResponse,
  ): AutoMovieCorePhysicalIcpPlanner.ISoles {
    return solesPhysicalDisturbanceResponse(scope);
  }

  /** Prepare the standing target on newly planted feet, right foot first. */
  export function preparePair(
    left: AutoMovieCorePhysicalDisturbanceForm.Foot,
    right: AutoMovieCorePhysicalDisturbanceForm.Foot,
  ): IResponsePair {
    return preparePhysicalDisturbanceResponsePair(left, right);
  }

  /** The authored capture point until a step fixes the new standing target. */
  export function target(scope: IResponse): AutoMovieCorePhysicalIcpPlannerTools.IState {
    return targetPhysicalDisturbanceResponse(scope);
  }

  /**
   * The push recovery's double-support fall test at a branch point.
   *
   * @param scope The response at the branch point.
   * @returns The response after the test.
   */
  export function test(scope: IResponse): IResponse {
    return testPhysicalDisturbanceResponse(scope);
  }

  /** One element of `contacts` of `IResponse`. */
  export interface IResponseContact {
    /** When this set of limbs starts standing, local seconds. */
    start: number;

    /** The places in `IResponse.placed` of the limbs standing on the floor. */
    feet: number[];

    /** The world contact outlines, in the same order. */
    outlines: readonly AutoMovieCorePhysicalSupportSpanContacts.IContact[];
  }

  /** The result of `attempt`. */
  export interface IAttemptResult {
    /** Whether the swing sole holds the touchdown capture point in reach. */
    holds: boolean;

    /** Whether the candidate has a preferred swing time to step in. */
    capturable: boolean;
  }
}
