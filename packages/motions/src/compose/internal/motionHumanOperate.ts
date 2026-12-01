import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLeanInto,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionManner,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { operateCorrection } from "../../affordance/internal/operateCorrection";
import { operateDrive } from "../../affordance/internal/operateDrive";
import { operateHand } from "../../affordance/internal/operateHand";
import { operateInsert } from "../../affordance/internal/operateInsert";
import { operateInsertRoute } from "../../affordance/internal/operateInsertRoute";
import { operateState } from "../../affordance/internal/operateState";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { AutoMovieMotionHumanArmPhrase } from "./AutoMovieMotionHumanArmPhrase";
import { AutoMovieMotionHumanArmTarget } from "./AutoMovieMotionHumanArmTarget";
import { AutoMovieMotionHumanBase } from "./AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanLeanInto } from "./AutoMovieMotionHumanLeanInto";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { composeMotionHumanAction } from "./composeMotionHumanAction";
import { motionClock } from "./motionClock";
import { motionHumanTiming } from "./motionHumanTiming";
import { motionManner } from "./motionManner";

/* Plan the approach, supported stroke and release of an operated mechanism. */
export namespace motionHumanOperate {
  /*
   * The hand drives the part from strokeStart to strokeEnd. The caller selects
   * the body part that supplies the balancing motion.
   */
  export const balance: IAutoMovieMotionHumanBalance = {
    from: { event: "strokeStart" },
    to: { event: "strokeEnd" },
  };

  /*
   * The pace of each mechanism's movement (provisional): a button's press in
   * 0.25 s, a knob at 180 degrees a second, a slider at 0.4 m/s, a door's
   * handle at 0.6 m/s along its arc.
   */
  export const PACE: Readonly<IPACEItem> = {
    press: 0.25,
    turn: 180,
    slide: 0.4,
    swing: 0.6,
  };

  /*
   * The share of the arm's length the wrist is kept within, so the elbow never
   * locks straight on a part (provisional).
   */
  export const REACH: number = 0.97;

  /*
   * The vertical share of a knob's axis from which it counts as a lid's, turned
   * with the fingers ahead instead of up.
   */
  export const UPRIGHT: number = Math.SQRT1_2;

  /*
   * The most a stoop to a part below the hips adds to the trunk's pitch,
   * degrees: about the straight-legged hip flexion the hamstrings allow, as a
   * normal straight-leg raise reaches roughly 80 degrees (provisional).
   */
  export const STOOP: number = 80;

  /*
   * The width of each part a hand aims at, metres (provisional).
   */
  export const WIDTH: Readonly<
    Record<IAutoMovieMotionHumanOperate.IMechanism["kind"], number>
  > = {
    button: 0.02,
    knob: 0.05,
    slider: 0.03,
    hinge: 0.03,
    insert: 0.03,
  };

  /*
   * The moving part's place at a progress of its movement (operateState.at).
   */
  export const state: typeof operateState.at = operateState.at;
  /*
   * Plan an operation.
   * Parameter entered: The action's context.
   * Returns: The plan.
   */
  export function plan(
    entered: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const routed: operateInsertRoute.IRouted = operateInsertRoute(entered, {
      reach: REACH,
      pace: PACE.slide,
      width: WIDTH.insert,
    });
    if (routed.plan !== undefined) return routed.plan;
    const context: typeof entered = routed.context;
    const body: IAutoMovieMotionHumanBody = context.body;
    const mechanism: IAutoMovieMotionHumanOperate.IMechanism =
      context.params.kind;
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      context.params.manner,
    );
    const at: IAutoMovieMotionTarget =
      mechanism.kind === "insert" ? mechanism.into : mechanism.at;
    const place: ReturnType<typeof context.aim> = context.aim(
      at,
      context.start,
    );

    // On a prop that articulates, the hand follows the part the prop poses
    // and the operation drives that articulation; a held prop inserted into
    // a socket is moved by the hand that holds it.
    const part: IAutoMovieMotionHumanOperateDrive.IPart | undefined =
      mechanism.kind === "insert"
        ? undefined
        : operateDrive.part(
            context,
            at,
            operateDrive.amount(mechanism),
            mechanism.kind,
          );

    const hinge: IAutoMovieMotionHumanOperateDrive.IHinge | undefined =
      mechanism.kind === "hinge"
        ? operateDrive.hinge(context, mechanism, part)
        : undefined;

    // The movement's length by the mechanism's pace.
    const operating: number = ((): number => {
      switch (mechanism.kind) {
        case "button":
          return PACE.press;
        case "knob":
          return Math.abs(mechanism.turn) / PACE.turn;
        case "slider":
          return Math.abs(mechanism.travel) / PACE.slide;
        case "hinge":
          return (
            (((Math.abs(mechanism.swing) * Math.PI) / 180) *
              operateDrive.radius(hinge!, place.point)) /
            PACE.swing
          );
        case "insert":
          return operateInsert.travel(mechanism) / PACE.slide;
      }
    })();

    const inserted: IAutoMovieMotionHumanStrikingHeld.ITool | undefined =
      mechanism.kind === "insert"
        ? operateInsert.tool(context, mechanism, side)
        : undefined;
    const origin: IAutoMovieMotionHumanArmTarget.IOrigin =
      AutoMovieMotionHumanArmTarget.origin(
        body,
        poseBones(
          body,
          context.entry.pose,
          undefined,
          HumanHand.frameBones(
            body,
            side,
            mechanism.kind === "button" ? "indexTip" : "grip",
          ),
        ),
        { origin: context.entry.posture.root, yaw: context.entry.posture.yaw },
        side,
        mechanism.kind === "button" ? "indexTip" : "grip",
      );
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        place.point,
        AutoMovieMotionHumanArmTarget.point(context.entry.posture, origin),
      ),
    );
    const reach: number = motionHumanTiming.aimed(
      distance,
      WIDTH[mechanism.kind],
    );
    const clock: IAutoMovieMotionClock = motionManner.time(
      motionClock.phrase({
        prepare: reach,
        wait: motionHumanTiming.PAUSES.brief,
        attack: operating,
        hold: motionHumanTiming.PAUSES.brief,
        retract: reach,
      }),
      modifiers,
    );
    const duration: number = clock.duration;
    const base: IAutoMovieMotionHumanActionPlan =
      AutoMovieMotionHumanBase.under(context, duration);
    const hand: ReturnType<typeof operateHand> = operateHand(context, {
      clock,
      place,
      part,
      hinge,
      inserted,
      upright: UPRIGHT,
    });
    const target: ReturnType<typeof operateHand>["target"] = hand.target;

    // The lean into a part beyond the standing arm.
    const standing: IAutoMovieMotionHumanPosture = base.posture(0);
    const lean: IAutoMovieMotionHumanLeanInto.ILean =
      AutoMovieMotionHumanLeanInto.solve({
        body,
        standing,
        side,
        share: REACH,
        // A part below the hips is stooped to, further than a standing reach.
        limit:
          place.point.y < body.measure.hipHeight
            ? STOOP
            : AutoMovieMotionHumanReach.LEAN_LIMIT,
        wrist: hand.wrist,
        // The arm on the part at the stroke's start, as the stroke grips it.
        arm: (posture: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal =>
          AutoMovieMotionHumanArmTarget.goal(body, side, target(posture, 0)),
        refuse: (beyond: number, limit: number): string =>
          `${context.subject}: the ${mechanism.kind} stays ${(1000 * beyond).toFixed(0)} mm beyond the ${side} arm at a lean of ${limit} degrees; a part this far is walked up to first`,
      });
    // Refuse at plan time a part whose movement leaves the reach. Over a
    // carrier the trunk is the carrier's (`overlay`: it claims only the
    // parts it moves), so the part is worked by the arm alone, and one that
    // would need a lean is refused there instead of leaned to.
    const grounded: boolean = context.carrier === undefined;
    for (let k: number = 0; !grounded && k <= 8; k++) {
      const needed: number = lean.pitch(standing, k / 8);
      if (needed > 1e-6)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "at",
          value: needed,
          feasible: { kind: "range", minimum: 0, maximum: 0, unit: "deg" },
          reason: `${context.subject}: the ${mechanism.kind} needs a lean of ${needed.toFixed(1)} degrees to reach, and the action it is performed over keeps the trunk for itself`,
          fix: "operate it as an action of its own, or bring the body nearer first",
        });
    }
    const window: IAutoMovieMotionHumanBalance.Window = HumanPhysics.prepare(
      context.params,
      { balance },
      context.start,
      { duration, events: clock.events() },
      context.instant,
    );
    const reachLean: IAutoMovieMotionHumanPrimitive | undefined = grounded
      ? lean.primitive(clock)
      : undefined;
    const corrections: IAutoMovieMotionHumanPrimitive[] =
      window === null
        ? []
        : [operateCorrection(body, window, base, clock, duration, reachLean)];
    const stroke: IAutoMovieMotionHumanArmPhrase.IStrokeProps & IPlanStroke = {
      body,
      clock,
      side,
      origin,
      contact: {
        kind: "grip",
        support:
          mechanism.kind === "insert"
            ? { kind: "prop", subject: mechanism.prop }
            : at.kind === "prop"
              ? { kind: "prop", subject: at.subject, carries: false }
              : { kind: "ground" },
      },
      // The part read at the write's own second: a moving part is
      // intercepted where it is, from the ready pose on.
      path: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
        progress: number,
      ): IAutoMovieMotionHumanArmTarget.ITarget =>
        target(posture, progress, seconds),
    };
    function compose(
      arm: IAutoMovieMotionHumanPrimitive,
    ): IAutoMovieMotionHumanActionPlan {
      return composeMotionHumanAction({
        base,
        clock,
        contact: "strokeEnd",
        primitives: [
          ...(window === null && reachLean !== undefined
            ? [reachLean]
            : corrections),
          arm,
        ],
      });
    }
    const plan: IAutoMovieMotionHumanActionPlan = {
      ...compose(AutoMovieMotionHumanArmPhrase.stroke(stroke)),
      ...HumanPhysics.declared(context.params, window),
      ...(part === undefined
        ? {}
        : { drives: [operateDrive.drive(part, clock)] }),
    };
    if (grounded && (part === undefined || mechanism.kind === "hinge")) {
      // A bearing stroke discards its onset elbow. A hinged part still
      // observes zero progress at the current film second, and an insertion
      // still validates its starting roll against the current trunk.
      const prepared: IAutoMovieMotionHumanActionPlan = compose(
        AutoMovieMotionHumanArmPhrase.preparedStroke(
          stroke,
          part !== undefined || mechanism.kind === "insert"
            ? (posture, seconds): void => {
                hand.wrist(posture, 0, seconds);
              }
            : undefined,
        ),
      );
      const sample: IAutoMovieMotionHumanPlayback.IPhase["sample"] = (
        ...args
      ) => ({ posture: prepared.posture(...args) });
      HumanPreparedPlayback.attach(plan, body, {
        mode: "posture",
        phases: [
          { from: clock.at("strokeStart"), to: clock.at("strokeEnd"), sample },
          { from: clock.at("strokeEnd"), to: clock.at("relax"), sample },
          { from: clock.at("relax"), to: duration, sample },
        ],
      });
    }
    return plan;
  }
}

/*
 * The record of `IPlanStroke`'s site.
 */
type IPlanStroke = {
  contact: NonNullable<IAutoMovieMotionHumanArmPhrase.IStrokeProps["contact"]>;
};

/*
 * The record of `IPACEItem`'s site.
 */
type IPACEItem = {
  press: number;
  turn: number;
  slide: number;
  swing: number;
};
