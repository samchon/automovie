import { attemptPhysicalDisturbanceResponse } from "../internal/physical-disturbance/attemptPhysicalDisturbanceResponse";
import { choosePhysicalDisturbanceResponse } from "../internal/physical-disturbance/choosePhysicalDisturbanceResponse";
import { createPhysicalDisturbanceResponse } from "../internal/physical-disturbance/createPhysicalDisturbanceResponse";
import { mergePhysicalDisturbanceResponse } from "../internal/physical-disturbance/mergePhysicalDisturbanceResponse";
import { plantedPhysicalDisturbanceResponse } from "../internal/physical-disturbance/plantedPhysicalDisturbanceResponse";
import type { preparePhysicalDisturbancePlacementPlan } from "../internal/physical-disturbance/preparePhysicalDisturbancePlacementPlan";
import type { preparePhysicalDisturbancePlacementReachable } from "../internal/physical-disturbance/preparePhysicalDisturbancePlacementReachable";
import { preparePhysicalDisturbanceResponsePair } from "../internal/physical-disturbance/preparePhysicalDisturbanceResponsePair";
import { preparePhysicalDisturbanceResponseSupport } from "../internal/physical-disturbance/preparePhysicalDisturbanceResponseSupport";
import { solesPhysicalDisturbanceResponse } from "../internal/physical-disturbance/solesPhysicalDisturbanceResponse";
import { supportPhysicalDisturbanceResponseOf } from "../internal/physical-disturbance/supportPhysicalDisturbanceResponseOf";
import { targetPhysicalDisturbanceResponse } from "../internal/physical-disturbance/targetPhysicalDisturbanceResponse";
import { testPhysicalDisturbanceResponse } from "../internal/physical-disturbance/testPhysicalDisturbanceResponse";
import { withPhysicalDisturbanceResponseReference } from "../internal/physical-disturbance/withPhysicalDisturbanceResponseReference";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalDisturbanceFollow } from "./AutoMovieEnginePhysicalDisturbanceFollow";
import type { AutoMovieEnginePhysicalDisturbanceForm } from "./AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlanner } from "./AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalPushRecovery } from "./AutoMovieEnginePhysicalPushRecovery";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "./AutoMovieEnginePhysicalSupportSpanContacts";

/**
 * A disturbance response while it is laid.
 *
 * The state every branch point reads and moves, and their shared support,
 * step and placement rules.
 */
export namespace AutoMovieEnginePhysicalDisturbanceResponse {
  /** The step a single-support plan rides on. */
  export interface IStep {
    /** The stance's planted limbs merged into one support (`merge`). */
    support: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The stance's planted limbs. */
    stance: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[];

    /** The stance's planted limbs' places in `IResponse.placed`. */
    planted: number[];

    /** The swinging limb. */
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The swinging limb's place in `IResponse.placed`. */
    limb: number;

    /** The footstep, a world floor point. */
    target: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The active swing in the action clock. */
    flight: AutoMovieEnginePhysicalDisturbanceFollow.ISwing;

    /** The touchdown, local seconds. */
    touchdown: number;

    /** The single-support plan to the footstep. */
    plan: AutoMovieEnginePhysicalIcpPlanner.ISinglePlan;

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
    input: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanInput;

    /** The pendulum's rate, per second. */
    omega: number;

    /** The first push, local seconds. */
    t0: number;

    /** The authored capture point and its rate. */
    authored: AutoMovieEnginePhysicalIcpPlannerTools.IState;

    /** The closed-form pieces laid so far. */
    pieces: AutoMovieEnginePhysicalDisturbanceFollow.IPreparedPiece[];

    /** The branch points passed so far. */
    branches: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanBranch[];

    /** The pushes still to come, in time order. */
    pushes: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush[];

    /** The policy's reaction time, seconds. */
    reaction: number;

    /** The transfer to standing's exit error, metres. */
    tolerance: number;

    /** The ICP controller's across gain. */
    across: number;

    /** The push recovery's double-support update. */
    doubleSupport: (
      input: AutoMovieEnginePhysicalPushRecovery.IDoubleSupportInput,
    ) => AutoMovieEnginePhysicalPushRecovery.IDoubleSupportResult;

    /** Nominal swing trial times, in policy order. */
    swingTimes: readonly number[];

    /** Geometry of the currently planted limbs. */
    support: IPreparedSupport;

    /** The plan and support already bound to an interval solver. */
    motion: AutoMovieEnginePhysicalDisturbanceFollow.IPreparedFollow;

    /** Where each foot stands. */
    placed: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[];

    /** Each swing's cubic. */
    swings: AutoMovieEnginePhysicalDisturbanceFollow.ISwing[];

    /** Which limbs stand on the floor from when. */
    contacts: IResponseContact[];

    /**
     * The two sides a plan rides on after a step, in lateral order.
     *
     * The stance, its planted limbs merged (`merge`), and the stepping limb.
     */
    pair: IResponsePair | undefined;

    /** The capture point and centre of mass now. */
    state: AutoMovieEnginePhysicalDisturbanceForm.IState;

    /** Now, local seconds. */
    t: number;

    /** The phase now. */
    mode: AutoMovieEnginePhysicalDisturbanceForm.IPiece["phase"];

    /** When the capture point left the support, if it has. */
    outside: number | undefined;

    /** The push recovery's state. */
    recovery: AutoMovieEnginePhysicalPushRecovery.IState;

    /** The step a fall triggers: when, and which limb swings. */
    trigger: IResponseTrigger | undefined;

    /** The step being taken. */
    step: IStep | undefined;

    /** The transfer to standing's plan and its exit. */
    hold: IResponseHold | undefined;

    /** The standing cubic's end, local seconds. */
    standingEnd: number | undefined;

    /** The last footstep laid. */
    footstep: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanResult["footstep"];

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
    left: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The right side's foot. */
    right: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The final pivot where this pair stands at rest. */
    target: AutoMovieEnginePhysicalIcpPlannerTools.IState;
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
    input: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanInput,
  ): IResponse {
    return createPhysicalDisturbanceResponse(input);
  }

  /** Bind the plan to the prepared geometry of its current stance. */
  export function withReference(
    scope: IResponse,
    reference: AutoMovieEnginePhysicalDisturbanceForm.IReference,
  ): IResponse {
    return withPhysicalDisturbanceResponseReference(scope, reference);
  }

  /** The outlines, hull and centroids laid at a contact change. */
  export function prepareSupport(
    feet: readonly AutoMovieEnginePhysicalDisturbanceForm.Foot[],
    omega: number,
  ): IPreparedSupport {
    return preparePhysicalDisturbanceResponseSupport(feet, omega);
  }

  /** Fixed geometry until the next contact change. */
  export interface IPreparedSupport {
    /** The convex hull of every foot's outline. */
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];

    /** Each foot's outline, in the feet's order. */
    outlines: readonly AutoMovieEnginePhysicalSupportSpanContacts.IContact[];

    /** Whether a floor point lies inside `polygon`. */
    inside(point: AutoMovieEnginePhysicalPlanarPolygon.IPoint): boolean;

    /** Each foot's centroid; the hull's centroid for a single foot. */
    centers: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];

    /** Bind a reference to this support. */
    follow(reference: AutoMovieEnginePhysicalDisturbanceForm.IReference):
      AutoMovieEnginePhysicalDisturbanceFollow.IPreparedFollow;
  }

  /** The limbs planted now. */
  export function planted(
    scope: IResponse,
  ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] {
    return plantedPhysicalDisturbanceResponse(scope);
  }

  /** The support the feet's outlines span. */
  export function supportOf(
    feet: readonly AutoMovieEnginePhysicalDisturbanceForm.Foot[],
  ): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return supportPhysicalDisturbanceResponseOf(feet);
  }

  /**
   * Merge the planted limbs into one foot while a limb swings.
   *
   * Their outline's hull in a frame at its centroid, facing as the swinging
   * limb, on its opposite side; a single limb is itself.
   */
  export function merge(
    stance: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    hull: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot {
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
    feet: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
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
    stance: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  ): IAttemptResult {
    return attemptPhysicalDisturbanceResponse(scope, stance, swing);
  }

  /** The soles of the pair a plan rides on after a step. */
  export function soles(
    scope: IResponse,
  ): AutoMovieEnginePhysicalIcpPlanner.ISoles {
    return solesPhysicalDisturbanceResponse(scope);
  }

  /** Prepare the standing target on newly planted feet, right foot first. */
  export function preparePair(
    left: AutoMovieEnginePhysicalDisturbanceForm.Foot,
    right: AutoMovieEnginePhysicalDisturbanceForm.Foot,
  ): IResponsePair {
    return preparePhysicalDisturbanceResponsePair(left, right);
  }

  /** The authored capture point until a step fixes the new standing target. */
  export function target(scope: IResponse): AutoMovieEnginePhysicalIcpPlannerTools.IState {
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
    outlines: readonly AutoMovieEnginePhysicalSupportSpanContacts.IContact[];
  }

  /** The result of `attempt`. */
  export interface IAttemptResult {
    /** Whether the swing sole holds the touchdown capture point in reach. */
    holds: boolean;

    /** Whether the candidate has a preferred swing time to step in. */
    capturable: boolean;
  }
}
