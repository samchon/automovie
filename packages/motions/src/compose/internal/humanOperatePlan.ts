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
  IAutoMovieMotionHumanPerformanceAim,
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
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { humanArmPhraseStroke } from "./humanArmPhraseStroke";
import { prepareHumanArmPhrasedStroke } from "./prepareHumanArmPhrasedStroke";
import { humanArmTargetGoal } from "./humanArmTargetGoal";
import { humanArmTargetOrigin } from "./humanArmTargetOrigin";
import { humanArmTargetPoint } from "./humanArmTargetPoint";
import { humanBaseUnder } from "./humanBaseUnder";
import { solveHumanLeanInto } from "./solveHumanLeanInto";
import { HUMAN_REACH_LEAN_LIMIT } from "./HUMAN_REACH_LEAN_LIMIT";
import { composeMotionHumanAction } from "./composeMotionHumanAction";
import { motionManner } from "./motionManner";
import { motionClockPhrase } from "./motionClockPhrase";
import { HUMAN_TIMING_PAUSES } from "./HUMAN_TIMING_PAUSES";
import { humanTimingAimed } from "./humanTimingAimed";
import { motionMannerTime } from "./motionMannerTime";
import { humanOperateBalance } from "./humanOperateBalance";
import { HUMAN_OPERATE_PACE } from "./HUMAN_OPERATE_PACE";
import { HUMAN_OPERATE_REACH } from "./HUMAN_OPERATE_REACH";
import { HUMAN_OPERATE_UPRIGHT } from "./HUMAN_OPERATE_UPRIGHT";
import { HUMAN_OPERATE_STOOP } from "./HUMAN_OPERATE_STOOP";
import { HUMAN_OPERATE_WIDTH } from "./HUMAN_OPERATE_WIDTH";

/*
 * Plan an operation.
 * Parameter entered: The action's context.
 * Returns: The plan.
 */
export function humanOperatePlan(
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
  const place: IAutoMovieMotionHumanPerformanceAim.IResult = context.aim(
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
  const origin: IAutoMovieMotionHumanArmTarget.IOrigin =
    humanArmTargetOrigin(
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
      humanArmTargetPoint(context.entry.posture, origin),
    ),
  );
  const reach: number = humanTimingAimed(
    distance,
    HUMAN_OPERATE_WIDTH[mechanism.kind],
  );
  const clock: IAutoMovieMotionClock = motionMannerTime(
    motionClockPhrase({
      prepare: reach,
      wait: HUMAN_TIMING_PAUSES.brief,
      attack: operating,
      hold: HUMAN_TIMING_PAUSES.brief,
      retract: reach,
    }),
    modifiers,
  );
  const duration: number = clock.duration;
  const base: IAutoMovieMotionHumanActionPlan =
    humanBaseUnder(context, duration);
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
  const lean: IAutoMovieMotionHumanLeanInto.ILean =
    solveHumanLeanInto({
      body,
      standing,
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
        humanArmTargetGoal(body, side, target(posture, 0)),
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
    { balance: humanOperateBalance },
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
    ...compose(humanArmPhraseStroke(stroke)),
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
      prepareHumanArmPhrasedStroke(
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

type IPlanStroke = {
  contact: NonNullable<IAutoMovieMotionHumanArmPhrase.IStrokeProps["contact"]>;
};
