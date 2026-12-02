import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLeanInto,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionManner,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { HUMAN_OPERATE_PACE } from "../../compose/internal/HUMAN_OPERATE_PACE";
import { HUMAN_OPERATE_REACH } from "../../compose/internal/HUMAN_OPERATE_REACH";
import { HUMAN_OPERATE_STOOP } from "../../compose/internal/HUMAN_OPERATE_STOOP";
import { HUMAN_OPERATE_UPRIGHT } from "../../compose/internal/HUMAN_OPERATE_UPRIGHT";
import { HUMAN_OPERATE_WIDTH } from "../../compose/internal/HUMAN_OPERATE_WIDTH";
import { HUMAN_REACH_LEAN_LIMIT } from "../../compose/internal/HUMAN_REACH_LEAN_LIMIT";
import { HUMAN_TIMING_PAUSES } from "../../compose/internal/HUMAN_TIMING_PAUSES";
import { humanArmPhraseStroke } from "../../compose/internal/humanArmPhraseStroke";
import { prepareHumanArmPhrasedStroke } from "../../compose/internal/prepareHumanArmPhrasedStroke";
import { prepareHumanArmTargetGoal } from "../../compose/internal/humanArmTargetGoal";
import { prepareHumanArmTargetOrigin } from "../../compose/internal/humanArmTargetOrigin";
import { prepareHumanArmTargetPoint } from "../../compose/internal/humanArmTargetPoint";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { prepareHumanTimingAimed } from "../../compose/internal/humanTimingAimed";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { motionManner } from "../../compose/internal/motionManner";
import { motionMannerTime } from "../../compose/internal/motionMannerTime";
import { prepareHumanLeanInto } from "../../compose/internal/solveHumanLeanInto";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { operateCorrection } from "./operateCorrection";
import { operateDrive } from "./operateDrive";
import { operateHand } from "./operateHand";
import { operateInsert } from "./operateInsert";
import { operateInsertRoute } from "./operateInsertRoute";

/* Register the shared mechanism operation with the stock cuts. */
export namespace operate {
  export const name: AutoMovieMotionHumanActionName = "operate";
  /*
   * The hand drives the part from strokeStart to strokeEnd. The caller selects
   * the body part that supplies the balancing motion.
   */
  export const balance: IAutoMovieMotionHumanBalance = {
    from: { event: "strokeStart" },
    to: { event: "strokeEnd" },
  };
  export const overlay: boolean = true;

  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [
      {
        window: { start: "relax", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    walk: [
      {
        window: { start: "relax", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
  };

  /*
   * Plan an operation.
   * Parameter entered: The action's context.
   * Returns: The plan.
   */
  export function plan(
    entered: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const routed: operateInsertRoute.IRouted = operateInsertRoute(entered, {
      reach: HUMAN_OPERATE_REACH,
      pace: HUMAN_OPERATE_PACE.slide,
      width: HUMAN_OPERATE_WIDTH.insert,
    });
    if (routed.plan !== undefined) return routed.plan;
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams> =
      routed.context;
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
    const place: IAutoMovieMotionHumanPerformanceAim.IResult = context.prepareAim(
      at,
    )(context.offset);

    // On a prop that articulates, the hand follows the part the prop poses
    // and the operation drives that articulation; a held prop inserted into
    // a socket is moved by the hand that holds it.
    const part: IAutoMovieMotionHumanOperateDrive.IPart | undefined =
      mechanism.kind === "insert"
        ? undefined
        : operateDrive.preparePart(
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
          return HUMAN_OPERATE_PACE.press;
        case "knob":
          return Math.abs(mechanism.turn) / HUMAN_OPERATE_PACE.turn;
        case "slider":
          return Math.abs(mechanism.travel) / HUMAN_OPERATE_PACE.slide;
        case "hinge":
          return (
            (((Math.abs(mechanism.swing) * Math.PI) / 180) *
              operateDrive.radius(hinge!, place.point)) /
            HUMAN_OPERATE_PACE.swing
          );
        case "insert":
          return operateInsert.travel(mechanism) / HUMAN_OPERATE_PACE.slide;
      }
    })();

    const inserted: IAutoMovieMotionHumanStrikingHeld.ITool | undefined =
      mechanism.kind === "insert"
        ? operateInsert.tool(context, mechanism, side)
        : undefined;
    const surface: "indexTip" | "grip" =
      mechanism.kind === "button" ? "indexTip" : "grip";
    const origin: IAutoMovieMotionHumanArmTarget.IOrigin =
      prepareHumanArmTargetOrigin(
        body,
        side,
        surface,
      )(
        preparePoseBones(
          body,
          HumanHand.frameBones(body, side, surface),
        )(context.entry.pose),
        { origin: context.entry.posture.root, yaw: context.entry.posture.yaw },
      );
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        place.point,
        prepareHumanArmTargetPoint(origin)(context.entry.posture),
      ),
    );
    const reach: number = prepareHumanTimingAimed(
      HUMAN_OPERATE_WIDTH[mechanism.kind],
    )(distance);
    const clock: IAutoMovieMotionClock = motionMannerTime(
      motionClockPhrase({
        prepare: reach,
        delay: HUMAN_TIMING_PAUSES.brief,
        attack: operating,
        hold: HUMAN_TIMING_PAUSES.brief,
        retract: reach,
      }),
      modifiers,
    );
    const end: number = clock.end;
    const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(context, end);
    const hand: ReturnType<typeof operateHand> = operateHand(context, {
      clock,
      place,
      part,
      hinge,
      inserted,
      upright: HUMAN_OPERATE_UPRIGHT,
    });
    const target: ReturnType<typeof operateHand>["target"] = hand.target;

    // The lean into a part beyond the standing arm.
    const standing: IAutoMovieMotionHumanPosture = base.posture(0);
    const goal: ReturnType<typeof prepareHumanArmTargetGoal> =
      prepareHumanArmTargetGoal(body, side);
    const lean: IAutoMovieMotionHumanLeanInto.ILean = prepareHumanLeanInto({
      body,
      side,
      share: HUMAN_OPERATE_REACH,
      // A part below the hips is stooped to, further than a standing reach.
      limit:
        place.point.y < body.measure.hipHeight
          ? HUMAN_OPERATE_STOOP
          : HUMAN_REACH_LEAN_LIMIT,
      wrist: hand.wrist,
      // The arm on the part at the stroke's start, as the stroke grips it.
      arm: (posture: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal =>
        goal(target(posture, 0)),
      refuse: (beyond: number, limit: number): string =>
        `${context.subject}: the ${mechanism.kind} stays ${(1000 * beyond).toFixed(0)} mm beyond the ${side} arm at a lean of ${limit} degrees; a part this far is walked up to first`,
    })(standing);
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
      context.offset,
      { end, events: clock.events() },
      context.time,
    );
    const reachLean: IAutoMovieMotionHumanPrimitive | undefined = grounded
      ? lean.primitive(clock)
      : undefined;
    const corrections: IAutoMovieMotionHumanPrimitive[] =
      window === null
        ? []
        : [operateCorrection(body, window, base, clock, end, reachLean)];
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
        t: number,
        ratio: number,
      ): IAutoMovieMotionHumanArmTarget.ITarget => target(posture, ratio, t),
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
    const composed: IAutoMovieMotionHumanActionPlan = compose(
      humanArmPhraseStroke(stroke),
    );
    const declared = {
      ...HumanPhysics.declared(context.params, window),
      ...(part === undefined
        ? {}
        : { drives: [operateDrive.drive(part, clock)] }),
    };
    const planned: IAutoMovieMotionHumanActionPlan = {
      ...composed,
      ...declared,
      ...(composed.prepare === undefined
        ? {}
        : {
            prepare: (): IAutoMovieMotionHumanActionPlan => ({
              ...composed.prepare!(),
              ...declared,
              ...(planned.playback === undefined
                ? {}
                : { playback: planned.playback }),
            }),
          }),
    };
    if (grounded && (part === undefined || mechanism.kind === "hinge")) {
      // A bearing stroke discards its onset elbow. A hinged part still
      // observes zero progress at the current film second, and an insertion
      // still validates its starting roll against the current trunk.
      const prepared: IAutoMovieMotionHumanActionPlan = compose(
        prepareHumanArmPhrasedStroke(
          stroke,
          part !== undefined || mechanism.kind === "insert"
            ? (posture, t): void => {
                hand.wrist(posture, 0, t);
              }
            : undefined,
        ),
      );
      const sample: IAutoMovieMotionHumanPlayback.IPhase["sample"] = (
        ...args
      ) => ({ posture: prepared.posture(...args) });
      HumanPreparedPlayback.attach(planned, body, {
        mode: "posture",
        phases: [
          {
            start: clock.time("strokeStart"),
            end: clock.time("strokeEnd"),
            sample,
          },
          {
            start: clock.time("strokeEnd"),
            end: clock.time("relax"),
            sample,
          },
          { start: clock.time("relax"), end, sample },
        ],
      });
    }
    return planned;
  }
}

type IPlanStroke = {
  contact: NonNullable<IAutoMovieMotionHumanArmPhrase.IStrokeProps["contact"]>;
};
