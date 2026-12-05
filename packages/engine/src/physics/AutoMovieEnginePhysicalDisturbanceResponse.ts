import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalDisturbanceFollow } from "./AutoMovieEnginePhysicalDisturbanceFollow";
import { AutoMovieEnginePhysicalDisturbanceForm } from "./AutoMovieEnginePhysicalDisturbanceForm";
import {
  AutoMovieEnginePhysicalDisturbancePlacement,
} from "./AutoMovieEnginePhysicalDisturbancePlacement";
import { AutoMovieEnginePhysicalFootstepAdjustor } from "./AutoMovieEnginePhysicalFootstepAdjustor";
import { AutoMovieEnginePhysicalIcpController } from "./AutoMovieEnginePhysicalIcpController";
import { AutoMovieEnginePhysicalIcpPlanner } from "./AutoMovieEnginePhysicalIcpPlanner";
import {
  AutoMovieEnginePhysicalIcpPlannerCmps,
} from "./AutoMovieEnginePhysicalIcpPlannerCmps";
import type {
  AutoMovieEnginePhysicalIcpPlannerTools,
} from "./AutoMovieEnginePhysicalIcpPlannerTools";
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";
import {
  AutoMovieEnginePhysicalPushRecovery,
} from "./AutoMovieEnginePhysicalPushRecovery";
import { AutoMovieEnginePhysicalSupportSpanContacts } from "./AutoMovieEnginePhysicalSupportSpanContacts";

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
    planAt: ReturnType<typeof AutoMovieEnginePhysicalDisturbancePlacement.preparePlan>;

    /** Read the same stance's reach from a new centre and capture point. */
    reachable: ReturnType<typeof AutoMovieEnginePhysicalDisturbancePlacement.prepareReachable>;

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
    const { omega } = input;
    const t0: number = input.seconds;
    const authored: AutoMovieEnginePhysicalIcpPlannerTools.IState = {
      position: { ...input.authored.position },
      velocity: { ...input.authored.velocity },
    };
    const reference = AutoMovieEnginePhysicalDisturbanceForm.constant(
      t0,
      authored.position,
    );
    const support: IPreparedSupport = prepareSupport(input.feet, omega);
    return {
      input,
      omega,
      t0,
      authored,
      pieces: [],
      branches: [{ kind: "push", time: t0 }],
      pushes: [...(input.pushes ?? [])]
        .filter((push): boolean => push.seconds > t0)
        .sort((a, b): number => a.seconds - b.seconds),
      reaction: Math.max(0, input.reactionSeconds ?? 0),
      tolerance: AutoMovieEnginePhysicalIcpPlanner.DEFAULTS.maxErrorToStanding,
      across: AutoMovieEnginePhysicalIcpController.ZULU.kpOrthogonal,
      swingTimes: AutoMovieEnginePhysicalPushRecovery.swingTimes(
        AutoMovieEnginePhysicalDisturbanceForm.ZULU.swingTime,
        AutoMovieEnginePhysicalDisturbanceForm.ZULU.controlDt,
      ),
      support,
      motion: support.follow(reference),
      doubleSupport: AutoMovieEnginePhysicalPushRecovery.prepareDoubleSupport({
        dt: AutoMovieEnginePhysicalDisturbanceForm.ZULU.controlDt,
        period: AutoMovieEnginePhysicalDisturbanceForm.ZULU.controlDt,
      }),

      // The feet: where each stands from when, each swing's cubic, and which
      // stand on the floor from when.
      placed: [...input.feet],
      swings: [],
      contacts: [
        {
          start: t0,
          feet: input.feet.map((_, index: number): number => index),
          outlines: support.outlines,
        },
      ],
      pair: undefined,
      state: {
        xi: {
          x: input.center.x + input.velocity.x / omega,
          z: input.center.z + input.velocity.z / omega,
        },
        c: { x: input.center.x, z: input.center.z },
      },
      t: t0,
      mode: "double",
      outside: undefined,
      recovery: AutoMovieEnginePhysicalPushRecovery.initial(),
      trigger: undefined,
      step: undefined,
      hold: undefined,
      standingEnd: undefined,
      footstep: undefined,
      fallen: undefined,
    };
  }

  /** Bind the plan to the prepared geometry of its current stance. */
  export function withReference(
    scope: IResponse,
    reference: AutoMovieEnginePhysicalDisturbanceForm.IReference,
  ): IResponse {
    return {
      ...scope,
      motion: scope.support.follow(reference),
    };
  }

  /** The outlines, hull and centroids laid at a contact change. */
  export function prepareSupport(
    feet: readonly AutoMovieEnginePhysicalDisturbanceForm.Foot[],
    omega: number,
  ): IPreparedSupport {
    const contacts = feet.map(AutoMovieEnginePhysicalDisturbanceForm.contact);
    const polygon = AutoMovieEnginePhysicalSupportSpanContacts.hull(contacts);
    const inside = AutoMovieEnginePhysicalPlanarPolygon.prepareInside(polygon);
    return {
      polygon,
      inside,
      outlines: contacts,
      follow: AutoMovieEnginePhysicalDisturbanceFollow.prepareSupportFollow(
        polygon,
        omega,
        inside,
      ),
      centers: contacts.map((contact) =>
        AutoMovieEnginePhysicalPlanarPolygon.centroid(
          contacts.length === 1
            ? polygon
            : AutoMovieEnginePhysicalSupportSpanContacts.hull([contact]),
        ),
      ),
    };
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
    return scope.contacts[scope.contacts.length - 1]!.feet.map(
      (
        index: number,
      ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot =>
        scope.placed[index]!,
    );
  }

  /** The support the feet's outlines span. */
  export function supportOf(
    feet: readonly AutoMovieEnginePhysicalDisturbanceForm.Foot[],
  ): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return AutoMovieEnginePhysicalSupportSpanContacts.hull(
      feet.map(AutoMovieEnginePhysicalDisturbanceForm.contact),
    );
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
    if (stance.length === 1) return stance[0]!;
    const origin: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.toWorld(
      AutoMovieEnginePhysicalPlanarPolygon.centroid(hull),
    );
    const frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame = {
      origin,
      forward: swing.frame.forward,
    };
    const local: (
      point: AutoMovieEnginePhysicalPlanarPolygon.ILocalPoint,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
      AutoMovieEnginePhysicalPlanarPolygon.prepareLocal(frame);
    const lateral: number = local(swing.frame.origin).y;
    return {
      bone: stance
        .map(
          (
            foot: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
          ): string => foot.bone,
        )
        .join("+"),
      side: lateral > 0 ? "right" : "left",
      frame,
      polygon: AutoMovieEnginePhysicalPlanarPolygon.hull(
        hull.map(
          (p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
            local(AutoMovieEnginePhysicalDisturbanceForm.toWorld(p)),
        ),
      ),
    };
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
    const ranked: IChooseRankedItem[] = feet
      .map(
        (
          foot: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
          index: number,
        ) => {
          const at: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.toWorld(scope.support.centers[index]!);
          return {
            foot,
            index,
            distance: Math.hypot(
              scope.state.xi.x - at.x,
              scope.state.xi.z - at.z,
            ),
          };
        },
      )
      .sort((a, b): number => b.distance - a.distance || b.index - a.index);
    const trials = ranked.map(({ foot, index }) => ({
      index,
      ...attempt(
        scope,
        feet.filter((_, other: number): boolean => other !== index),
        foot,
      ),
    }));
    const chosen: (typeof trials)[number] | undefined =
      trials.find((trial): boolean => trial.holds) ??
      trials.find((trial): boolean => trial.capturable) ??
      trials[0];
    if (chosen === undefined) throw new Error("No planted limb to swing.");
    return chosen.index;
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
    const support = supportOf(stance);
    const reachable: (
      remaining: number,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
      AutoMovieEnginePhysicalDisturbancePlacement.prepareReachable(
        scope,
        swing,
        support,
      )(scope.state);
    const preferred = AutoMovieEnginePhysicalDisturbancePlacement.preferred(
      reachable,
      AutoMovieEnginePhysicalDisturbanceForm.ZULU.swingTime,
      scope.swingTimes,
    );
    if (preferred.time <= 0) return { holds: false, capturable: false };
    const duration: number = Math.max(
      AutoMovieEnginePhysicalDisturbanceForm.ZULU.minimumSwingTime,
      Math.min(
        AutoMovieEnginePhysicalDisturbanceForm.ZULU.swingTime,
        preferred.time,
      ),
    );
    const region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
      duration === preferred.time && preferred.region !== undefined
        ? preferred.region
        : reachable(duration);
    if (region.length < 3) return { holds: false, capturable: true };
    const projected: AutoMovieEnginePhysicalFootstepAdjustor.IResult =
      AutoMovieEnginePhysicalFootstepAdjustor.prepareAdjust({
        support: AutoMovieEnginePhysicalPlanarPolygon.centroid(support),
        region,
      })({
        position: AutoMovieEnginePhysicalDisturbanceForm.toLocal(swing.frame.origin),
        outline: AutoMovieEnginePhysicalPlanarPolygon.hull(AutoMovieEnginePhysicalDisturbanceForm.outline(swing).map(AutoMovieEnginePhysicalDisturbanceForm.toLocal)),
      });
    const trial: AutoMovieEnginePhysicalDisturbanceForm.IState =
      AutoMovieEnginePhysicalDisturbanceFollow.follow({
        phase: "single",
        reference: AutoMovieEnginePhysicalDisturbanceForm.segmented(
          scope.t,
          AutoMovieEnginePhysicalDisturbancePlacement.preparePlan(
            scope,
            merge(stance, swing, support),
            swing,
          )(
            AutoMovieEnginePhysicalDisturbanceForm.toWorld(projected.position),
            duration,
          ),
        ),
        support,
        start: scope.t,
        end: scope.t + duration,
        xi: scope.state.xi,
        c: scope.state.c,
        omega: scope.omega,
      }).state;
    const facing: (
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
      AutoMovieEnginePhysicalPlanarPolygon.prepareWorld({
        origin: { x: 0, z: 0 },
        forward: swing.frame.forward,
      });
    const holding: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalPlanarPolygon.hull(
      swing.polygon.map(
        (v: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
          AutoMovieEnginePhysicalDisturbanceForm.toLocal(
            AutoMovieEnginePhysicalDisturbanceForm.add(trial.xi, facing(v), -1),
          ),
      ),
    );
    return {
      holds: AutoMovieEnginePhysicalPlanarPolygon.intersect(region, holding).length >= 3,
      capturable: true,
    };
  }

  /** The soles of the pair a plan rides on after a step. */
  export function soles(
    scope: IResponse,
  ): AutoMovieEnginePhysicalIcpPlanner.ISoles {
    return {
      left: scope.pair!.left.frame,
      right: scope.pair!.right.frame,
    };
  }

  /** Prepare the standing target on newly planted feet, right foot first. */
  export function preparePair(
    left: AutoMovieEnginePhysicalDisturbanceForm.Foot,
    right: AutoMovieEnginePhysicalDisturbanceForm.Foot,
  ): IResponsePair {
    const position = AutoMovieEnginePhysicalIcpPlannerCmps.prepareBetween(
      right,
      AutoMovieEnginePhysicalIcpPlanner.DEFAULTS,
    )(left);
    return { left, right, target: { position, velocity: { x: 0, z: 0 } } };
  }

  /** The authored capture point until a step fixes the new standing target. */
  export function target(scope: IResponse): AutoMovieEnginePhysicalIcpPlannerTools.IState {
    return scope.pair?.target ?? scope.authored;
  }

  /**
   * The push recovery's double-support fall test at a branch point.
   *
   * @param scope The response at the branch point.
   * @returns The response after the test.
   */
  export function test(scope: IResponse): IResponse {
    if (scope.mode === "single") return scope;
    const feet: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] =
      planted(scope);
    const fall: ITestFall = scope.doubleSupport({
      state: scope.recovery,
      capture: AutoMovieEnginePhysicalDisturbanceForm.toLocal(scope.state.xi),
      desired: AutoMovieEnginePhysicalDisturbanceForm.toLocal(
        scope.motion.at(scope.t).position,
      ),
      support: scope.support.polygon,
      inside: scope.support.inside,
      feet: scope.support.centers,
    });
    if (fall.swing === undefined)
      return {
        ...scope,
        recovery: fall.state,
        outside: undefined,
        trigger: undefined,
      };
    const outside: number = scope.outside ?? scope.t;
    const fallen: IResponse = { ...scope, recovery: fall.state, outside };
    return {
      ...fallen,
      trigger: {
        time: Math.max(scope.t, outside + scope.reaction),
        swing:
          scope.contacts[scope.contacts.length - 1]!.feet[
            choose(fallen, feet)
          ]!,
      },
    };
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

  /** A planted foot ranked by its distance from the capture point. */
  interface IChooseRankedItem {
    /** The planted foot. */
    foot: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The foot's place among the planted feet. */
    index: number;

    /** The capture point's floor distance from the foot's centre, metres. */
    distance: number;
  }

  /** The double-support fall test's outcome. */
  interface ITestFall {
    /** The push recovery's state after the test. */
    state: AutoMovieEnginePhysicalPushRecovery.IState;

    /** The foot to swing, when the test calls for a step. */
    swing?: number;
  }
}
