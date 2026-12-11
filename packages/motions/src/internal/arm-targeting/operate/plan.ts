import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionError,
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
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionManner,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanVariation } from "../../../authoring/AutoMovieMotionHumanVariation";
import { humanArmPhraseStroke } from "../../arm-motion-phrases/humanArmPhraseStroke";
import { prepareHumanTimingAimed } from "../../authored-motion-timing/prepareHumanTimingAimed";
import { prepareHumanLeanInto } from "../../balance-reading/prepareHumanLeanInto";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { frameBones as humanHandFrameBones } from "../../hand-placement/human-hand/frameBones";
import { declared as humanPhysicsDeclared } from "../../law/human-physics/declared";
import { prepare as humanPhysicsPrepare } from "../../law/human-physics/prepare";
import { HUMAN_OPERATE_DWELL } from "../../object-affordances/operation/HUMAN_OPERATE_DWELL";
import { HUMAN_OPERATE_PACE } from "../../object-affordances/operation/HUMAN_OPERATE_PACE";
import { HUMAN_OPERATE_RATE } from "../../object-affordances/operation/HUMAN_OPERATE_RATE";
import { HUMAN_OPERATE_REACH } from "../../object-affordances/operation/HUMAN_OPERATE_REACH";
import { HUMAN_OPERATE_STOOP } from "../../object-affordances/operation/HUMAN_OPERATE_STOOP";
import { HUMAN_OPERATE_UPRIGHT } from "../../object-affordances/operation/HUMAN_OPERATE_UPRIGHT";
import { HUMAN_OPERATE_WIDTH } from "../../object-affordances/operation/HUMAN_OPERATE_WIDTH";
import { amount as operateDriveAmount } from "../../object-affordances/operation/operate-drive/amount";
import { drive as operateDriveDrive } from "../../object-affordances/operation/operate-drive/drive";
import { hinge as operateDriveHinge } from "../../object-affordances/operation/operate-drive/hinge";
import { hingeStrokeDuration } from "../../object-affordances/operation/operate-drive/hingeStrokeDuration";
import { preparePart as operateDrivePreparePart } from "../../object-affordances/operation/operate-drive/preparePart";
import { radius as operateDriveRadius } from "../../object-affordances/operation/operate-drive/radius";
import type { IRouted as IOperateInsertRouteRouted } from "../../object-affordances/operation/operate-insert-route/IRouted";
import { operateCorrection } from "../../object-affordances/operation/operateCorrection";
import { operateHand } from "../../object-affordances/operation/operateHand";
import { operateInsertRoute } from "../../object-affordances/operation/operateInsertRoute";
import { humanBaseUnder } from "../../partner-contact/humanBaseUnder";
import { composeMotionHumanAction } from "../../phase-clock/composeMotionHumanAction";
import { motionManner } from "../../phase-clock/motionManner";
import { motionMannerTime } from "../../phase-clock/motionMannerTime";
import { HUMAN_REACH_LEAN_LIMIT } from "../../reach-range/HUMAN_REACH_LEAN_LIMIT";
import { motionClockPhrase } from "../../staged-motion/partner-sequences/motionClockPhrase";
import { tool as operateInsertTool } from "../../striking-held/operate-insert/tool";
import { travel as operateInsertTravel } from "../../striking-held/operate-insert/travel";
import { prepareHumanArmTargetGoal } from "../prepareHumanArmTargetGoal";
import { prepareHumanArmTargetOrigin } from "../prepareHumanArmTargetOrigin";
import { prepareHumanArmTargetPoint } from "../prepareHumanArmTargetPoint";
import type { IPlanStroke } from "./IPlanStroke";
import { balance as operateBalance } from "./balance";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { requireHumanValidation } from "../../human-refusal-diagnostics/requireHumanValidation";

type IOperationResult = IAutoMovieResult<
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan | null
>;

/**
 * Plan an operation.
 * Parameter entered: The action's context.
 * Returns: The plan.
 */
export function plan(
  entered: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
): IAutoMovieMotionHumanActionPlan {
  return requireHumanValidation(prepareOperatePlan(entered));
}

/** Prepare the mechanism plan and keep the composition's located findings. */
export function prepareOperatePlan(
  entered: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
): IOperationResult {
  const prepared: IAutoMovieResult<IOperationResult, IAutoMovieMotionError, null> =
    readHumanValidation(entered, () => prepare(entered));
  return prepared.success ? prepared.value : prepared;
}

function prepare(
  entered: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
): IOperationResult {
  const routed: IOperateInsertRouteRouted = operateInsertRoute(entered, {
    reach: HUMAN_OPERATE_REACH,
    pace: HUMAN_OPERATE_PACE.slide,
    width: HUMAN_OPERATE_WIDTH.insert,
  });
  if (routed.plan !== undefined) return { success: true, value: routed.plan };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams> =
    routed.context;
  const body: IAutoMovieMotionHumanBody = context.body;
  const mechanism: IAutoMovieMotionHumanOperate.IMechanism =
    context.params.kind;
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    context.params.hand,
  );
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
  const part: ReturnType<typeof operateDrivePreparePart> =
    mechanism.kind === "insert"
      ? undefined
      : operateDrivePreparePart(
          context,
          at,
          operateDriveAmount(mechanism),
          mechanism.kind,
        );

  const hinge: IAutoMovieMotionHumanOperateDrive.IHinge | undefined =
    mechanism.kind === "hinge"
      ? operateDriveHinge(context, mechanism, part)
      : undefined;
  const radius: number =
    hinge === undefined ? 0 : operateDriveRadius(hinge, place.point);

  // The movement's length by the mechanism's pace, at this performer's and
  // this take's rate.
  const rate: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, {
      range: HUMAN_OPERATE_RATE,
    });
  const nominal: number = ((): number => {
    switch (mechanism.kind) {
      case "button":
        return HUMAN_OPERATE_PACE.press;
      case "knob":
        return Math.abs(mechanism.turn) / HUMAN_OPERATE_PACE.turn;
      case "slider":
        return Math.abs(mechanism.travel) / HUMAN_OPERATE_PACE.slide;
      case "hinge":
        return (
          (((Math.abs(mechanism.swing) * Math.PI) / 180) * radius) /
          HUMAN_OPERATE_PACE.swing
        );
      case "insert":
        return operateInsertTravel(mechanism) / HUMAN_OPERATE_PACE.slide;
    }
  })();
  const minimum: number =
    mechanism.kind === "hinge" && mechanism.load !== undefined
      ? hingeStrokeDuration(mechanism, mechanism.load, part, radius)
      : 0;
  // The force bound is in film seconds, after the manner stretches the stroke.
  const operating: number = Math.max(
    nominal / rate.value,
    minimum / modifiers.tempo,
  );

  const inserted: IAutoMovieMotionHumanStrikingHeld.ITool | undefined =
    mechanism.kind === "insert"
      ? operateInsertTool(context, mechanism, side)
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
        humanHandFrameBones(body, side, surface),
      )(context.entry.pose),
      { origin: context.entry.posture.root, yaw: context.entry.posture.yaw },
    );
  const distance: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
      place.point,
      prepareHumanArmTargetPoint(origin)(context.entry.posture),
    ),
  );
  // The hand reaches the part and leaves it in the aimed time to its width;
  // it dwells on the part before and after working it, at this performer's
  // and this take's dwell.
  const reach: number = prepareHumanTimingAimed(
    HUMAN_OPERATE_WIDTH[mechanism.kind],
  )(distance);
  const [before, after]: IAutoMovieMotionHumanVariation.IQuantified[] = [
    0, 1,
  ].map(
    (repeat: number): IAutoMovieMotionHumanVariation.IQuantified =>
      AutoMovieMotionHumanVariation.quantity(context, {
        range: HUMAN_OPERATE_DWELL,
        repeat,
      }),
  );
  const variations: readonly IAutoMovieMotionHumanVariation.IUse[] = [
    rate.use,
    before!.use,
    after!.use,
  ];
  const clock: IAutoMovieMotionClock = motionMannerTime(
    motionClockPhrase({
      prepare: reach,
      delay: before!.value,
      attack: operating,
      hold: after!.value,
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
    ...(hand.linearWrist === undefined
      ? {}
      : { linearWrist: hand.linearWrist }),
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
      throw createHumanMotionAbort({
        kind: "reach",
        axis: "at",
        value: needed,
        feasible: { kind: "range", minimum: 0, maximum: 0, unit: "deg" },
        reason: `${context.subject}: the ${mechanism.kind} needs a lean of ${needed.toFixed(1)} degrees to reach, and the action it is performed over keeps the trunk for itself`,
        fix: "operate it as an action of its own, or bring the body nearer first",
      });
  }
  const window: IAutoMovieMotionHumanBalance.Window = humanPhysicsPrepare(
    context.params,
    { balance: operateBalance },
    context.offset,
    { end, events: clock.events() },
    context.time,
    context.notice,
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
  ): ReturnType<typeof composeMotionHumanAction> {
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
  const composed: ReturnType<typeof composeMotionHumanAction> = compose(
    humanArmPhraseStroke(stroke),
  );
  if (composed.value === null) return { ...composed, value: null };
  const declared: Pick<
    IAutoMovieMotionHumanActionPlan, "balanceWindow" | "variations" | "drives"
  > = {
    ...humanPhysicsDeclared(context.params, window),
    variations,
    ...(part === undefined
      ? {}
      : { drives: [operateDriveDrive(part, clock)] }),
  };
  const motion: IAutoMovieMotionHumanActionPlan = composed.value;
  const value: IAutoMovieMotionHumanActionPlan = {
    ...motion,
    ...declared,
    ...(motion.prepare === undefined
      ? {}
      : {
          prepare: (): IAutoMovieMotionHumanActionPlan => ({
            ...motion.prepare!(),
            ...declared,
          }),
        }),
  };
  return { ...composed, value };
}
