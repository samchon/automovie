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
 * A disturbance response while it is laid (`preparePhysicalDisturbanceSpan`):
 * the state every branch point reads and moves, and the support, step and
 * placement rules the branch points share.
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

    /** The touchdown, local seconds. */
    touchdown: number;

    /** The single-support plan to the footstep. */
    plan: AutoMovieEnginePhysicalIcpPlanner.ISinglePlan;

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
    pieces: AutoMovieEnginePhysicalDisturbanceForm.IPiece[];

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

    /** Where each foot stands. */
    placed: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[];

    /** Each swing's cubic. */
    swings: AutoMovieEnginePhysicalDisturbanceFollow.ISwing[];

    /** Which limbs stand on the floor from when. */
    contacts: IResponseContact[];

    /**
     * The two sides a plan rides on after a step: the stance, its planted limbs
     * merged into one support (`merge`), and the stepping limb, by their
     * lateral order.
     */
    pair: IResponsePair | undefined;

    /** The capture point and centre of mass now. */
    state: AutoMovieEnginePhysicalDisturbanceForm.IState;

    /** Now, local seconds. */
    t: number;

    /** The phase now. */
    mode: AutoMovieEnginePhysicalDisturbanceForm.IPiece["phase"];

    /** The plan's capture point now. */
    reference: AutoMovieEnginePhysicalDisturbanceForm.IReference;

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
    /** The transfer's capture-point plan. */
    reference: AutoMovieEnginePhysicalDisturbanceForm.IReference;

    /** When the transfer ends, local seconds. */
    done: number;

    /**
     * Whether the capture point's error was checked at the transfer's end,
     * which extends the transfer once by the time the error takes to decay.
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
  }

  /**
   * The response at the first push: the state just after it, every foot planted
   * as authored, and the authored capture point at rest as the plan.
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
      reference: AutoMovieEnginePhysicalDisturbanceForm.constant(t0, authored.position),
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
   * The stance while a limb swings, any number of planted limbs merged into one
   * support the planner reads as a foot: their outline's hull in a frame at its
   * centroid, facing as the swinging limb faces, on the side opposite it
   * (`AutoMovieEnginePhysicalSupportSpanContacts.remaining`); a single limb is
   * itself.
   */
  export function merge(
    stance: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot {
    if (stance.length === 1) return stance[0]!;
    const hull: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = supportOf(stance);
    const origin: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.toWorld(AutoMovieEnginePhysicalPlanarPolygon.centroid(hull));
    const frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame = { origin, forward: swing.frame.forward };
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
   * The swinging limb: of the planted limbs, from the farthest from the capture
   * point to the nearest, the last of equals first, as the push recovery keeps
   * the closest limb and swings the other
   * (`AutoMovieEnginePhysicalPushRecovery.prepareDoubleSupport` l.169-182,
   * PushRecoveryControlModule l.169-182), the first whose sole can hold its own
   * trial's capture point at touchdown (`attempt`); else the first that can
   * capture; else the farthest.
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
          const at: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.toWorld(AutoMovieEnginePhysicalPlanarPolygon.centroid(supportOf([foot])));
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
   * One candidate's step laid once in closed form: its preferred swing time and
   * region (`computePreferredSwingTimeForRecovering` l.197-220), its footstep
   * projected into the region (`AutoMovieEnginePhysicalFootstepAdjustor`), the
   * single-support response toward it, and whether its sole can hold the
   * response's capture point at touchdown within the region, the footstep check
   * the swing makes (`WalkingSingleSupportState` l.136-163).
   */
  export function attempt(
    scope: IResponse,
    stance: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
    swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  ): IAttemptResult {
    const reachable: (
      remaining: number,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
      AutoMovieEnginePhysicalDisturbancePlacement.prepareReachable(
        scope,
        stance,
        swing,
      );
    const preferred: number = AutoMovieEnginePhysicalDisturbancePlacement.preparePreferred(
      reachable,
    )(AutoMovieEnginePhysicalDisturbanceForm.ZULU.swingTime);
    if (preferred <= 0) return { holds: false, capturable: false };
    const duration: number = Math.max(
      AutoMovieEnginePhysicalDisturbanceForm.ZULU.minimumSwingTime,
      Math.min(AutoMovieEnginePhysicalDisturbanceForm.ZULU.swingTime, preferred),
    );
    const region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
      reachable(duration);
    if (region.length < 3) return { holds: false, capturable: true };
    const projected: AutoMovieEnginePhysicalFootstepAdjustor.IResult =
      AutoMovieEnginePhysicalFootstepAdjustor.prepareAdjust({
        support: AutoMovieEnginePhysicalPlanarPolygon.centroid(supportOf(stance)),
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
            merge(stance, swing),
            swing,
          )(
            AutoMovieEnginePhysicalDisturbanceForm.toWorld(projected.position),
            duration,
          ),
        ),
        support: supportOf(stance),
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
          AutoMovieEnginePhysicalDisturbanceForm.toLocal(AutoMovieEnginePhysicalDisturbanceForm.add(trial.xi, facing(v), -1)),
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

  /**
   * The standing target: the authored capture point while the feet stand as
   * authored; after a step, the reference's own, the final pivot between the
   * feet at rest, the right foot first
   * (`AutoMovieEnginePhysicalIcpPlannerCmps.prepareBetween` l.345-350, l.399-401), as
   * the authored stance no longer says where the body stands.
   */
  export function target(scope: IResponse): AutoMovieEnginePhysicalIcpPlannerTools.IState {
    if (scope.pair === undefined) return scope.authored;
    return {
      position: AutoMovieEnginePhysicalIcpPlannerCmps.prepareBetween(
        scope.pair.right,
        AutoMovieEnginePhysicalIcpPlanner.DEFAULTS,
      )(scope.pair.left),
      velocity: { x: 0, z: 0 },
    };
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
        AutoMovieEnginePhysicalDisturbanceForm.prepareEvaluate(
          scope.reference,
          scope.omega,
        )(scope.t).position,
      ),
      support: supportOf(feet),
      feet: feet.map(
        (
          foot: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
        ): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
          AutoMovieEnginePhysicalPlanarPolygon.centroid(supportOf([foot])),
      ),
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
  }

  interface IChooseRankedItem {
    foot: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;
    index: number;
    distance: number;
  }

  /** The result of `attempt`. */
  export interface IAttemptResult {
    /**
     * Whether the swing sole can hold the capture point at touchdown within the
     * reachable region.
     */
    holds: boolean;

    /** Whether the candidate has a preferred swing time to step in. */
    capturable: boolean;
  }

  interface ITestFall {
    state: AutoMovieEnginePhysicalPushRecovery.IState;
    swing?: number;
  }
}

/*
 * The closed forms the response is laid with.
 */
