import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrehension,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { prepareHumanTimingAimed } from "../../compose/internal/humanTimingAimed";
import { prepareMotionIntervalProgress } from "../../compose/internal/motionIntervalProgress";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { prepareHumanGraspReachAround } from "../../compose/internal/humanGraspReachAround";
import { HumanGraspTarget } from "../../compose/internal/HumanGraspTarget";
import { prepareCloseHumanGrip } from "../../compose/internal/closeHumanGrip";
import { prepareHumanGripBones } from "../../compose/internal/humanGripBones";
import { prepareHumanGripFingers } from "../../compose/internal/humanGripFingers";
import { HumanPrehension } from "./HumanPrehension";
import { HumanPreshape } from "./HumanPreshape";
import { pickUpAdjust } from "./pickUpAdjust";
import { pickUpAlong } from "./pickUpAlong";
import type { pickUpIntercept } from "./pickUpIntercept";
import { pickUpLift } from "./pickUpLift";
import { pickUpPosture } from "./pickUpPosture";
import type { pickUpSearch } from "./pickUpSearch";
import { pickUpStance } from "./pickUpStance";
import { preparePickUpDigitTrajectory } from "./preparePickUpDigitTrajectory";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * Plan a moving pick-up's reach, grasp and lift at a resolved interception.
 */
export function planPickUpGrasp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  interception: ReturnType<typeof pickUpIntercept>,
): IAutoMovieMotionHumanActionPlan {
  return plan(context, { type: "moving", interception })!;
}

export namespace planPickUpGrasp {
  /*
   * A standing power grasp around a single rigid capsule can require the
   * closure and wrist to be fitted together. Prepare that trajectory only when
   * the displayed fingers cannot seat on the capsule at the first wrist.
   */
  export function calibrated(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  ): IAutoMovieMotionHumanActionPlan | undefined {
    const { params, entry } = context;
    if (
      context.carrier !== undefined ||
      entry.base.kind !== "standing" ||
      params.use !== undefined ||
      entry.holds.left === params.prop ||
      entry.holds.right === params.prop
    )
      return undefined;
    const reader = context.prop(params.prop);
    const { prop } = reader;
    if (
      prop.shapes?.length !== 1 ||
      prop.shapes[0]?.kind !== "capsule" ||
      prop.fixed === true ||
      prop.soft !== undefined ||
      prop.motion !== undefined ||
      prop.hasArticulations === true ||
      prop.mounted !== undefined ||
      prop.worn !== undefined ||
      prop.held !== undefined ||
      reader.holderAt?.(context.offset) !== undefined ||
      reader.mountAt?.(context.offset) !== undefined ||
      reader.launchAt?.(context.offset) !== undefined
    )
      return undefined;
    const aperture = prop.affordances?.find(
      (site) => site.id === params.handle,
    );
    if (aperture === undefined || (aperture.grip ?? "power") !== "power")
      return undefined;
    const target = pickUpAlong(
      context,
      HumanGraspTarget(prop, params.handle).at(reader.frame(context.offset)),
    );
    if (Math.abs(target.width - 2 * prop.shapes[0].radius) >= 1e-8)
      return undefined;
    const lift =
      params.lift ??
      AutoMovieMotionHumanDefaults.number(context, { key: "lift.height" })
        .value;
    AutoMovieMotionHumanRefusal.Bound.least("lift", lift, 0, "m");
    return plan(context, { type: "stationary", target, lift });
  }
}

function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  options:
    | { type: "moving"; interception: ReturnType<typeof pickUpIntercept> }
    | {
        type: "stationary";
        target: IAutoMovieMotionHumanGrasp.ITarget;
        lift: number;
      },
): IAutoMovieMotionHumanActionPlan | undefined {
  const interception =
    options.type === "moving" ? options.interception : undefined;
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const steadied: boolean =
    context.entry.holds[side === "left" ? "right" : "left"] ===
    context.params.prop;
  const lift: number =
    options.type === "stationary"
      ? options.lift
      : (context.params.lift ?? (steadied ? 0 : 0.1));
  if (lift < 0) throw new Error("A pick up lifts a non-negative height");
  if (steadied && lift > 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "lift",
      value: lift,
      feasible: { kind: "range", minimum: 0, maximum: 0, unit: "m" },
      reason: `the other hand already holds ${context.params.prop}; a second grip steadies it and cannot lift it independently`,
      fix: "take the second grip without lifting, then move both hands together or hand the prop over",
    });
  const body: IAutoMovieMotionHumanBody = context.body;
  // The load phase between contact and lift-off (Johansson and Westling 1984).
  const loading: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "grip.load",
  }).value;

  // The grasp: where the hand goes, how it opens and how it closes.
  // The grip is taken from the side of its axis the arm can reach with the
  // hand turned as asked (a cylinder grips alike from any azimuth).
  const authored: IAutoMovieMotionHumanGrasp.ITarget =
    options.type === "stationary"
      ? options.target
      : options.interception.target;
  const carried: IAutoMovieVector3 | undefined =
    interception === undefined
      ? undefined
      : AutoMovieEngineVector3.scale(interception.velocity, loading / 2);

  // The body the grip is taken and the lift made from: the entry's, or the
  // entry lowered, turned or stepped, and how it carries the lift
  // (`pickUpStance`).

  const original = pickUpStance(
    context,
    side,
    lift,
    authored,
    carried,
    interception?.frame,
  );
  const collider =
    authored.colliders.length === 1 ? authored.colliders[0] : undefined;
  const close: ReturnType<typeof prepareCloseHumanGrip> = prepareCloseHumanGrip(
    body,
    side,
    authored.grip,
  );
  const first =
    interception === undefined
      ? close(original.found.chosen.shown, authored.colliders)
      : undefined;
  const aperture = HumanPrehension.aperture(authored.width);
  const candidate =
    first !== undefined &&
    collider !== undefined &&
    [
      first.gaps.Index,
      first.gaps.Middle,
      first.gaps.Ring,
      first.gaps.Little,
      first.gaps.Thumb,
    ].some((gap) => gap !== undefined && gap < -0.001)
      ? preparePickUpDigitTrajectory(body, side, collider)
      : undefined;
  let chosenStance = original;
  let fingers = first?.joints;
  let preparedDigits:
    | ReturnType<typeof preparePickUpDigitTrajectory>
    | undefined;
  if (candidate !== undefined) {
    const settled = pickUpStance(
      context,
      side,
      lift,
      { ...authored, width: authored.width + 0.006 },
      carried,
      interception?.frame,
    );
    const held = close(settled.found.chosen.shown, authored.colliders);
    const corrected = candidate.close(
      settled.found.chosen.shown,
      held.joints,
      aperture,
    );
    if (corrected !== undefined) {
      chosenStance = settled;
      fingers = corrected;
      preparedDigits = candidate;
    }
  }
  if (interception === undefined && preparedDigits === undefined)
    return undefined;
  const { found, lowered, raise }: pickUpStance.IChosen = chosenStance;
  const { chosen, bend, stance }: pickUpSearch.ISearched = found;
  const held: IAutoMovieMotionHumanPosture = stance.posture;
  const target: IAutoMovieMotionHumanGrasp.ITarget =
    prepareHumanGraspReachAround(authored)(chosen.turn);
  const grasp: IAutoMovieMotionHumanHand.IWrist = chosen.wrist;
  const reachable: ReturnType<
    ReturnType<typeof pickUpPosture.prepareReachable>
  > = pickUpPosture.prepareReachable(context, side)(held);
  reachable(grasp.point);

  // A round handle is wrapped alike at any roll about its bar
  // (`IAutoMovieAffordance.symmetry`), so the held hand is free to turn about
  // the bar (`IAutoMovieHumanLimbGoal.freedom`, a cylinder's), with the bar's centre as the
  // contact it turns about: both are the target's, carried into the frame the
  // grip's goal holds the hand in (its wrist at the grasp, its rotation as the
  // arm shows it), and both ride the lift unchanged.
  const round: boolean =
    context
      .prop(context.params.prop)
      .prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === context.params.handle,
      )?.symmetry === "round";
  const fixedLift: boolean = preparedDigits !== undefined && lift > 0;
  const unturn: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(chosen.shown.rotation);
  const contact: IAutoMovieVector3 | undefined =
    round || fixedLift
      ? AutoMovieEngineQuaternion.rotateVector(
          unturn,
          AutoMovieEngineVector3.subtract(target.point, grasp.point),
        )
      : undefined;
  const bar: Pick<IAutoMovieHumanLimbGoal, "contact" | "freedom"> = round
    ? {
        contact,
        freedom: {
          type: "cylinder",
          axis: AutoMovieEngineVector3.normalize(
            AutoMovieEngineQuaternion.rotateVector(unturn, target.axis),
          ),
        },
      }
    : {};
  // A calibrated lift moves the already seated bottle straight up. Hold its
  // grip point and attitude in the grasp frame through loading and lift.
  // MoveIt's AttachedBody places a rigid prop by composing its fixed
  // link-local pose with the displayed link (5399d29, attached_body.cpp).
  const liftingGrip: Pick<IAutoMovieHumanLimbGoal, "contact" | "freedom"> =
    fixedLift ? { contact, freedom: { type: "fixed" } } : bar;

  // The use is judged at its own pose, by its own measure: how far the
  // arm, fitted there within its ranges, leaves the working point off
  // where the use asks it (`HumanGrasp.IKey.judge`), within the held-tool
  // bound (`StrikingRoll.MISS`). What the grasp pose leaves unmet of an
  // asked tilt is no failure of the use: the fingers close where the arm
  // shows the hand, and the use's pose is built from that hand. Its key
  // follows the grasp's and the lift's (`pickUpSearch`); the next
  // action's demands after it are judged by that action's own plan.
  // A key the search never built leaves its demand wholly unmet.
  const unmet: number = chosen.keys[lift > 0 ? 2 : 1]?.judged ?? Infinity;
  if (context.params.use !== undefined && unmet > StrikingRoll.MISS)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "use",
      value: unmet,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: StrikingRoll.MISS,
        unit: "m",
      },
      reason: `no grasp of ${context.params.prop} by ${context.params.handle} lets the ${side} hand present its ${context.params.use.tip} on the ${context.params.use.line} line: the best (turned ${chosen.turn}, tilted ${chosen.tilt} degrees, the elbow ${chosen.departure.toFixed(0)} degrees off its hint) leaves the ${context.params.use.tip} ${(unmet * 1000).toFixed(1)} mm off its place at the use's pose`,
      fix: "turn the prop where it lies so the handle can be taken from the side its use needs, take it with the other hand, or name another line for the use",
    });

  // Where the arm alone cannot bring the wrist to its lifted place, the
  // trunk inclines or the stance straightens over the lift (`pickUpLift`).
  const rising: boolean = raise.trunk !== null || raise.share < 1;
  // The stance's body a share of the way down; the entry's when it was
  // not lowered.
  const way: pickUpPosture.IStance["at"] = (
    ratio: number,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture =>
    lowered === null ? held : lowered.at(ratio, projection);
  const raisedAt: ReturnType<typeof pickUpLift.prepare> = pickUpLift.prepare(
    body,
    raise,
    way,
  );

  const closed =
    fingers ?? close(chosen.shown, target.colliders).joints;
  const open: IAutoMovieMotionHumanPosture["joints"] = HumanPreshape.prepareOpen(
    body,
    side,
  )(closed, target.width).joints;
  const entry: IAutoMovieResolvedBone = preparePoseBones(body, [
    `${side}Hand`,
  ])(context.entry.pose)[AutoMovieEngineBoneIndex[`${side}Hand`]]!;

  // Timing: reach, load, lift.
  const reach: number =
    interception?.time ??
    HumanPrehension.duration(
      context.skill,
      context.random("reach"),
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(grasp.point, entry.worldPosition),
      ),
      target.width,
    );
  if (carried !== undefined)
    reachable(AutoMovieEngineVector3.add(grasp.point, carried));
  const aimed: ReturnType<typeof prepareHumanTimingAimed> =
    prepareHumanTimingAimed(0);
  const rise: number = lift > 0 ? aimed(lift) : 0;
  // A body lowered for the grip, or inclined for the lift, straightens
  // over as long as the reach after the lift, as a bend descends and
  // rises in one time.
  const liftOff: number = reach + loading;
  const end: number = liftOff + rise;
  const carry =
    preparedDigits === undefined || lift === 0
      ? undefined
      : AutoMovieMotionHumanFrame.prepareAt(context, {
          target: { type: "place", name: "carry", side },
        })(0).position;
  const wristAtLift = { ...grasp.point, y: grasp.point.y + lift };
  const carryWrist =
    carry === undefined
      ? undefined
      : AutoMovieEngineVector3.add(
          carry,
          AutoMovieEngineVector3.subtract(grasp.point, target.point),
        );
  const up: number = Math.max(
    lowered === null && !rising ? 0 : reach,
    carryWrist === undefined
      ? 0
      : aimed(AutoMovieEngineVector3.distance(wristAtLift, carryWrist)),
  );
  const duration: number = end + up;
  const transport: IAutoMovieMotionHumanPrehension.ITransport =
    HumanPrehension.prepareTransport(
      entry.worldPosition,
      grasp.point,
      target.approach,
      HumanPrehension.aperture(target.width),
      { from: entry.worldRotation, to: grasp.rotation },
      reach,
    );
  const peak: number = HumanPrehension.peak(context.random("peak"));
  /*
   * Add the support's remaining displacement as the fingers close, then brake.
   */
  function prepareInterceptionOffset(
    velocity: IAutoMovieVector3,
  ): (t: number) => IAutoMovieVector3 {
    const progress: ReturnType<typeof prepareMotionIntervalProgress> =
      prepareMotionIntervalProgress(peak, 1);
    return (t: number): IAutoMovieVector3 => {
      const sinceReach: number = t - reach;
      const load: number = Math.min(loading, sinceReach);
      return AutoMovieEngineVector3.scale(
        velocity,
        sinceReach < 0
          ? sinceReach * progress(t / reach)
          : load * (1 - load / (2 * loading)),
      );
    };
  }
  const interceptionOffset: ((t: number) => IAutoMovieVector3) | undefined =
    interception === undefined
      ? undefined
      : prepareInterceptionOffset(interception.velocity);
  const shapes: Parameters<typeof HumanPrehension.prepareShape>[0] = {
    entry: prepareHumanGripFingers(side)(context.entry.pose),
    open,
    closed,
  };
  const shapeAt: ReturnType<typeof HumanPrehension.prepareShape> =
    HumanPrehension.prepareShape(shapes, peak);
  const rest: IAutoMovieMotionHumanArmAngles.IAngles =
    prepareHumanArmAnglesAngles(side)(context.entry.pose);
  const hand: IAutoMovieMotionHumanContactWindow["part"] =
    side === "left" ? "leftHand" : "rightHand";
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const toCarry: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> | undefined =
    carryWrist === undefined
      ? undefined
      : AutoMovieEngineVector3.prepareLerp(wristAtLift, carryWrist);
  // The feet the entry bears on, and the frame each bears on.
  const planted: pickUpAdjust.IPlanted = {};
  for (const s of context.entry.supports)
    if (s.part === "leftFoot") planted.leftFoot = s.support;
    else if (s.part === "rightFoot") planted.rightFoot = s.support;
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: [
      { name: "gripClosed", ratio: reach / duration },
      ...(preparedDigits === undefined
        ? []
        : [{ name: "grip", ratio: reach / duration }]),
      ...(preparedDigits !== undefined && lift === 0
        ? []
        : [{ name: "liftOff", ratio: liftOff / duration }]),
      {
        name: "lifted",
        ratio:
          (preparedDigits !== undefined && lift === 0 ? reach : end) / duration,
      },
      ...(preparedDigits === undefined && up === 0
        ? []
        : [{ name: "upright", ratio: 1 }]),
    ],
    contacts: [
      // Each foot keeps the contact the entry has it in: a seated body's
      // hanging foot is not planted on a floor it does not reach.
      ...pickUpAdjust.preparePlants(lowered, planted)(
        reach,
        end,
        up,
        raise.share,
      ),
      // What else the body rests on at the entry, a seat or a back, it
      // keeps throughout.
      ...context.entry.supports
        .filter(
          (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
            s.part !== "leftFoot" && s.part !== "rightFoot",
        )
        .map(
          (
            s: IAutoMovieMotionHumanEntryState.ISupport,
          ): IAutoMovieMotionHumanContactWindow => ({
            ...s,
            start: 0,
            end: 1,
          }),
        ),
      {
        part: hand,
        kind: "grip",
        start: reach / duration,
        end: 1,
        support: {
          kind: "prop",
          subject: context.params.prop,
          ...(fixedLift ? { followDisplayedHand: true as const } : {}),
        },
      },
    ],
    holds: [
      {
        side,
        prop: context.params.prop,
        start: reach / duration,
        fingers: closed,
        ...(context.params.use === undefined
          ? {}
          : { use: context.params.use }),
      },
    ],
    contact: "gripClosed",
    posture: (
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.min(duration, Math.max(0, t));

      // The body at the second: the entry, lowered over the reach; over the
      // lift, inclined or straightened as far as the lift needs; and
      // straightened after it, back to the entry.
      let base: IAutoMovieMotionHumanPosture = held;
      if (clamped < reach) {
        if (lowered !== null)
          base = lowered.at(share(clamped / reach), projection);
      } else if (clamped <= end) {
        const k: number =
          rising && rise > 0
            ? share(Math.min(1, Math.max(0, (clamped - liftOff) / rise)))
            : 0;
        if (k > 0) base = raisedAt(1 - (1 - raise.share) * k, k, projection);
      } else {
        const m: number = 1 - share((clamped - end) / up);
        base = rising
          ? raisedAt(raise.share * m, m, projection)
          : way(m, projection);
      }
      /*
       * The wrist's transport, lift and optional conveyor displacement.
       */
      function point(time: number): IAutoMovieVector3 {
        if (toCarry !== undefined && time > end)
          return toCarry(share((time - end) / up));
        const wrist: IAutoMovieVector3 =
          time < reach
            ? transport.wrist(time)
            : {
                ...grasp.point,
                y:
                  grasp.point.y +
                  (rise > 0
                    ? lift * share(Math.min(1, (time - liftOff) / rise))
                    : 0),
              };
        return interceptionOffset === undefined
          ? wrist
          : AutoMovieEngineVector3.add(wrist, interceptionOffset(time));
      }

      // The posture with the fingers shaped as they are at the second, and
      // the arm's goal the transport's before the grip and the grip's after.
      const arm: IAutoMovieHumanLimbGoal = {
        point: point(clamped),
        rotation:
          clamped < reach ? transport.turn(clamped) : chosen.shown.rotation,
        bend,

        // The grip's own arm solution anchors the whole action, at one
        // constant weight: a weight that grew through the reach let the
        // fit change from one of its solutions to another at a single
        // instant, which showed as a step of the elbow.
        reference: chosen.reference,
        ...(clamped >= reach
          ? { planted: true, ...(clamped <= end ? liftingGrip : bar) }
          : {}),
      };
      return {
        ...base,
        joints: {
          ...base.joints,
          ...shapeAt(clamped / reach),
        },
        limbs:
          side === "left"
            ? { ...base.limbs, leftArm: arm }
            : { ...base.limbs, rightArm: arm },
      };
    },
  };

  // The lift is judged on the goal's own hand, fitted where the goal puts
  // it: what the body cannot raise as far as asked is refused, never lifted
  // less in silence.
  pickUpLift.judged(context, side, lift, goals, reach, end);

  // The arm's goal moves at every second, along the transport and with the
  // lift: it is planned as one admitted trajectory (`trajectoryArmGoal`), not fitted
  // afresh at each second, where two nearly tied solutions let one instant
  // take the other branch. The reach from the pose the arm was entered in is
  // the planner's own, timed and cleared as it lays it; the arm then holds
  // the grip through the lift, and as the body straightens after it keeps
  // the angles it lifted with, so the prop rides up with the body.
  // The load between the grip's close and the lift-off is the trajectory's own
  // hold: a posture frozen at the close and released at the lift-off shows a
  // step wherever the trajectory's hold has settled since the close.
  const traced: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
    context,
    plan: goals,
    side,
    rest,
    span: { start: 0, ready: reach, relax: end, end },
    after: "angles",
    ...(carryWrist === undefined
      ? {}
      : {
          transports: [
            { start: end, ready: duration, relax: duration, end: duration },
          ],
        }),
  });

  if (preparedDigits === undefined) return traced;
  const fit = preparedDigits;
  const handBone: AutoMovieHumanoidBone = `${side}Hand`;
  const wristDemand: readonly AutoMovieHumanoidBone[] = [handBone];
  // No bone twice: `humanGripBones` names a digit's three bones by that
  // digit's own name, and no digit is the hand.
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const handDemand: readonly AutoMovieHumanoidBone[] = [
    handBone,
    ...(["Thumb", "Index", "Middle", "Ring", "Little"] as const).flatMap(
      (digit) => bonesOf(digit),
    ),
  ];
  const readWrist = preparePoseBones(body, wristDemand);
  const readHand = preparePoseBones(body, handDemand);
  const resolveWrist: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, wristDemand);
  const resolveHand: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, handDemand);
  // The traced posture with the fingers a trajectory shapes, none while it is
  // being fitted.
  function prepareShaped(
    read: IAutoMovieMotionHumanActionPlan["posture"],
    digits:
      | ((ratio: number) => IAutoMovieMotionHumanPosture["joints"])
      | undefined,
  ): IAutoMovieMotionHumanActionPlan["posture"] {
    if (digits === undefined) return read;
    return (t, projection, evaluation) => {
      const laid = read(t, projection, evaluation);
      return { ...laid, joints: { ...laid.joints, ...digits(t / reach) } };
    };
  }
  function cannotGrip(): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "grip",
      value: context.params.handle,
      reason:
        "the displayed finger path cannot reach this power grip within the hand's clearance and aperture",
      fix: "move the handle outside the hand's sweep or author its approach from a clearer side",
    });
  }
  const verifyDisplayed: NonNullable<
    IAutoMovieMotionHumanActionPlan["verifyDisplayed"]
  > = (prepareBones) => {
    const bones = prepareBones(handDemand);
    if (!fit.verifies((ratio) => bones(context.offset + reach * ratio), peak))
      throw cannotGrip();
  };
  return {
    ...traced,
    prepare: (): IAutoMovieMotionHumanActionPlan => {
      const { prepare: _prepare, ...prepared } = traced.prepare?.() ?? traced;
      // The fit samples the admitted wrist and the sweep measures its digits.
      // Resolve those observations through the body's bound readers.
      const frames = fit.trajectory({
        closed,
        apex: aperture,
        peak,
        reference: shapeAt,
        wrist: (ratio) => {
          const laid = prepared.posture(ratio * reach);
          const hand = readWrist(resolveWrist(laid).pose)[
            AutoMovieEngineBoneIndex[handBone]
          ]!;
          return {
            point: hand.worldPosition,
            rotation: hand.worldRotation,
          };
        },
        display: (ratio, digits) => {
          const laid = prepared.posture(ratio * reach);
          const shaped: IAutoMovieMotionHumanPosture = {
            ...laid,
            joints: { ...laid.joints, ...digits(ratio) },
          };
          return readHand(resolveHand(shaped).pose);
        },
      });
      if (frames === undefined) throw cannotGrip();
      return {
        ...prepared,
        posture: prepareShaped(prepared.posture, frames),
        preparePosture: (channels) =>
          prepareShaped(
            prepared.preparePosture?.(channels) ?? prepared.posture,
            frames,
          ),
        verifyDisplayed,
      };
    },
    verifyDisplayed,
  };
}
