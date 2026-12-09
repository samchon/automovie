import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanSit,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { mapHumanActionPlan } from "../../action-preparation/mapHumanActionPlan";
import { sitCarried } from "../../action-preparation/sitCarried";
import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import { humanArmPlannedTogether } from "../../arm-pose-planning/humanArmPlannedTogether";
import { humanArmCarryCarried } from "../../arm-trajectory/humanArmCarryCarried";
import { prepareHumanArmSwing } from "../../arm-trajectory/swing/prepareHumanArmSwing";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareArmrest as seatedHandsPrepareArmrest } from "../../body-kinematics/seated-hands/prepareArmrest";
import { prepareHands as seatedHandsPrepareHands } from "../../body-kinematics/seated-hands/prepareHands";
import { contact as humanSupportFrameContact } from "../../carrier-support/human-support-frame/contact";
import { entered as humanSupportFrameEntered } from "../../carrier-support/human-support-frame/entered";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { prepend as prepareSitWorkingFeetPrepend } from "../../foot-support/prepare-sit-working-feet/prepend";
import { prepareSitWorkingFeet } from "../../foot-support/prepareSitWorkingFeet";
import { prepareStandFeet } from "../../foot-support/prepareStandFeet";
import { prepareStandingLegs } from "../../foot-support/prepareStandingLegs";
import { declared as humanPhysicsDeclared } from "../../law/human-physics/declared";
import type { ISeat as IPrepareSeatedMaterialSeat } from "../../material-contact/geometry/prepare-seated-material/ISeat";
import { refusal as prepareSeatedMaterialRefusal } from "../../material-contact/geometry/prepare-seated-material/refusal";
import { prepareSeatedMaterial } from "../../material-contact/geometry/prepareSeatedMaterial";
import { composeMotionHumanAction } from "../../phase-clock/composeMotionHumanAction";
import { motionManner } from "../../phase-clock/motionManner";
import { HumanMountOnPlan as planMountOn } from "../../rider-placement/mount-transfers/HumanMountOnPlan";
import { prepareSeatedPalms } from "../../rider-placement/mount-transfers/prepareSeatedPalms";
import { prepareSitBalance } from "../../seated-placement/prepareSitBalance";
import { prepareSitHandSpans } from "../../seated-placement/prepareSitHandSpans";
import { prepareSitHands } from "../../seated-placement/prepareSitHands";
import { ratio as seatedRatio } from "../../seated-placement/seated-2/ratio";
import { descent as seatedTrajectoryDescent } from "../../seated-placement/seated-trajectory/descent";
import { flexion as seatedTrajectoryFlexion } from "../../seated-placement/seated-trajectory/flexion";
import { check as seatedCheck } from "../../seated-placement/seated/check";
import { high as seatedHigh } from "../../seated-placement/seated/high";
import { point as seatedPoint } from "../../seated-placement/seated/point";
import { prepareSocket as seatedPrepareSocket } from "../../seated-placement/seated/prepareSocket";
import type { IHand as ISitHandSpansHand } from "../../seated-placement/sit-hand-spans/IHand";
import type { ISpans as ISitHandSpansSpans } from "../../seated-placement/sit-hand-spans/ISpans";
import { prepareProgress } from "../../seated-placement/sit-hand-spans/prepareProgress";
import { prepareSitLowering } from "../../trunk-pose/prepareSitLowering";
import { BACKS as SIT_PLACE_BACKS } from "../../vehicle-transfers/sit-place/BACKS";
import { prepareReach as sitPlacePrepareReach } from "../../vehicle-transfers/sit-place/prepareReach";
import type { IInputs as IStationarySeatAdmissionInputs } from "../stationary-seat-admission/IInputs";
import type { IPath as IStationarySeatAdmissionPath } from "../stationary-seat-admission/IPath";
import { take as stationarySeatAdmissionTake } from "../stationary-seat-admission/take";
import { ACROSS as HUMAN_SEATING_ACROSS } from "./ACROSS";
import type { ArmGoal as HumanSeatingArmGoal } from "./ArmGoal";
import { CONTACT as HUMAN_SEATING_CONTACT } from "./CONTACT";
import { CROSS as HUMAN_SEATING_CROSS } from "./CROSS";
import { CROSSED as HUMAN_SEATING_CROSSED } from "./CROSSED";
import { DOWN as HUMAN_SEATING_DOWN } from "./DOWN";
import { FACING as HUMAN_SEATING_FACING } from "./FACING";
import { FLEXED as HUMAN_SEATING_FLEXED } from "./FLEXED";
import type { IBackFit as IHumanSeatingBackFit } from "./IBackFit";
import type { IHangingBase as IHumanSeatingHangingBase } from "./IHangingBase";
import type { IPlanFit as IHumanSeatingPlanFit } from "./IPlanFit";
import type { IPlanTrialResult as IHumanSeatingPlanTrialResult } from "./IPlanTrialResult";
import type { IThighSample as IHumanSeatingThighSample } from "./IThighSample";
import { REACHING as HUMAN_SEATING_REACHING } from "./REACHING";
import { admitCommit as humanSeatingAdmitCommit } from "./admitCommit";
import { fitHeight as humanSeatingFitHeight } from "./fitHeight";
import { seatFloor as humanSeatingSeatFloor } from "./seatFloor";

/*
 * Sitting down on a chair, bench or stool from standing in front of it: the
 * body's seat socket is lowered onto the seat while the trunk leans forward and
 * the feet stay where they stand.
 *
 * Stand-to-sit is the rise reversed under eccentric control (Kralj, Jaeger and
 * Munih 1990, J Biomech 23:1123): the hips travel back and down, the trunk
 * flexes forward to keep the weight over the feet until the seat takes it, then
 * the trunk settles into the seated posture. The goal is the seat socket on its
 * point on the seat (seated); the root follows from that goal and the
 * trunk's pitch, the planted legs and the hands are solved by inverse
 * kinematics. The socket moves back over the first 70 % of the descent, no
 * further than keeps the centre of mass where it stands over the feet until a
 * pendulum's time constant before contact (Hof, Gazendam and Sinke 2005), over
 * which the body comes down onto the seat, and down from 10 % to its end, so it
 * reaches the seat from above; the trunk pitches forward to its peak by 45 % of
 * the descent and settles after contact; each hand is brought to its rest along
 * the arm trajectory planner's path, onto its armrest as the seat takes the
 * body, the two supports loaded together where the armrest lies nearest the
 * shoulder, or, with none, onto its thigh from contact to seated, once the
 * thighs no longer rise under it, the fingers straightening to lie flat.
 *
 * Peak trunk flexion `35 + 50 (1 - r)` degrees and descent time `2 (1 + 0.6 (1
 *
 * - R))`seconds for a seat at`r`of the popliteal height (provisional
 *   coefficients; a lower seat needs more trunk flexion and more time, Janssen,
 *   Bussmann and Stam 2002, and sit-to-stand takes about 1.5 to 2.5 s in
 *   healthy adults). Contact comes at 75 % of the descent. The seated back
 *   is`upright`(pitch 0),`lean`(12 degrees back onto a backrest, which the seat
 *   must have) or`slump` (pelvis 10 degrees back, chest 12 and spine 8 flexed),
 *   all provisional.
 *
 * The performer must stand facing within 20 degrees of the seat's heading with
 * feet the legs can reach from the seat; otherwise the sit is refused with the
 * range of foot distances that work. Events `commit` (the last instant the
 * sitting can be abandoned for standing), `seatContact` and `seated`; the seat
 * window starts at contact.
 *
 * A seat above 1.2 of the popliteal height, or one sat astride, is got onto
 * instead (HumanMountOn): the feet leave the floor for the seat's rests
 * or hang, under the same parameters, events and cancel table.
 */

/**
 * Plan a sit.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the seat is too low for the body, the performer
 * does not face away from it, the feet are out of reach of a seat inside
 * the band, the body stands more than a leg's length from a high seat, or
 * `lean` has no backrest.
 */
export function prepare(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
  timing?: IAutoMovieMotionHumanBase.ISeatClock,
): IAutoMovieMotionHumanActionPlan {
  const admission: ReturnType<typeof stationarySeatAdmissionTake> =
    stationarySeatAdmissionTake(context.handover);
  const body: IAutoMovieMotionHumanBody = context.body;
  const seat: IAutoMovieMotionHumanSeated.ISeat = context.params.seat;
  // The seat's height is measured from the floor the feet stand on, a
  // boat's or a stage's as well as the ground.
  const under: number = humanSeatingSeatFloor(context);
  seatedCheck(body, seat, under);
  const back: NonNullable<IAutoMovieMotionHumanSit.IParams["back"]> =
    context.params.back ?? "upright";
  if (back === "lean" && seat.back === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "back",
      value: "lean",
      feasible: { kind: "alternatives", values: ["upright", "slump"] },
      reason: `leaning back needs a seat with a backrest`,
      fix: "give the seat a back, or sit upright",
    });
  const turn: number = AutoMovieEngineMath.shortestDegrees(
    seat.yaw - context.entry.posture.yaw,
  );
  if (Math.abs(turn) > HUMAN_SEATING_FACING)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "seat",
      value: turn,
      feasible: {
        kind: "range",
        minimum: -HUMAN_SEATING_FACING,
        maximum: HUMAN_SEATING_FACING,
        unit: "degrees",
      },
      reason: `stands ${turn.toFixed(1)} degrees off the seat's heading; turn to within ${HUMAN_SEATING_FACING} degrees of facing away from the seat first`,
      fix: `turn to within ${HUMAN_SEATING_FACING} degrees of facing away from the seat first, or turn the seat`,
    });
  if (timing !== undefined) {
    AutoMovieMotionHumanRefusal.Bound.within(
      "end",
      timing.end,
      0,
      Number.MAX_VALUE,
      "s",
      "minimum",
    );
    AutoMovieMotionHumanRefusal.Bound.within(
      "seated",
      timing.seated,
      0,
      timing.end,
      "s",
      "minimum",
    );
  }
  if (seatedHigh(body, seat, under) || seat.astride === true)
    return planMountOn(
      context,
      seat,
      SIT_PLACE_BACKS[back],
      turn,
      under,
      timing,
    );
  // The feet stand on that floor.
  const entered: Record<AutoMovieHumanSide, IAutoMovieVector3> =
    prepareStandFeet(body)(context.entry, context.entry.posture.yaw).flat;
  const nominal: IAutoMovieVector3 = seatedPoint(body, seat);
  let goal: IAutoMovieVector3 = nominal;
  let final: (typeof SIT_PLACE_BACKS)[typeof back] = SIT_PLACE_BACKS[back];
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = {
    ...body.relaxed,
    ...body.upright.joints,
  };
  const adjusted: ReturnType<typeof prepareSitWorkingFeet> =
    prepareSitWorkingFeet(context, entered, goal, final.pitch, relaxed);
  const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> =
    adjusted?.feet ?? entered;
  const admit: ReturnType<typeof sitPlacePrepareReach> =
    sitPlacePrepareReach(body);
  admit(seat, goal, feet, final.pitch);

  const r: number = seatedRatio(body, seat, under);
  const prefix: number = adjusted?.prefix.end ?? 0;
  const descent: number =
    timing === undefined
      ? seatedTrajectoryDescent(r) *
        motionManner(context, context.params.manner).tempo
      : timing.seated - prefix;
  const peak: number = seatedTrajectoryFlexion(r);
  const contact: number =
    timing?.contact === undefined
      ? HUMAN_SEATING_CONTACT * descent
      : timing.contact - prefix;
  if (timing !== undefined) {
    AutoMovieMotionHumanRefusal.Bound.above("seated", descent, 0, "s");
    AutoMovieMotionHumanRefusal.Bound.within(
      "seatContact",
      contact,
      0,
      descent,
      "s",
      "minimum",
    );
    if (timing.commit !== undefined)
      humanSeatingAdmitCommit(contact + prefix, timing.commit);
  }
  const across: number = HUMAN_SEATING_ACROSS * descent;
  const hold: number =
    timing === undefined
      ? (context.params.hold ?? 1)
      : timing.end - timing.seated;
  AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
  const duration: number = descent + hold;
  const yaw0: number = context.entry.posture.yaw;
  const start: IAutoMovieVector3 = seatedPrepareSocket(body)(
    adjusted?.entry ?? context.entry.posture,
  );

  // Crossed at the ankles: once seated the left foot lifts and is set down ahead of the right ankle and across it, by shares of the feet's own spacing at rest (provisional).
  const crossed: boolean = context.params.legs === "crossed";
  if (crossed)
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, HUMAN_SEATING_CROSS, "s");
  const apart: number = Math.abs(
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!.x - body.rest[AutoMovieEngineBoneIndex.rightFoot]!.x,
  );
  const crossing: IAutoMovieVector3 = {
    x:
      feet.right.x +
      HUMAN_SEATING_CROSSED.ahead * apart * Math.sin((seat.yaw * Math.PI) / 180) -
      HUMAN_SEATING_CROSSED.over * apart * Math.cos((seat.yaw * Math.PI) / 180),
    y: feet.left.y,
    z:
      feet.right.z +
      HUMAN_SEATING_CROSSED.ahead * apart * Math.cos((seat.yaw * Math.PI) / 180) +
      HUMAN_SEATING_CROSSED.over * apart * Math.sin((seat.yaw * Math.PI) / 180),
  };
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const standing: ReturnType<typeof prepareStandingLegs> =
    prepareStandingLegs(body);
  function legsAt(
    root: IAutoMovieVector3,
    yaw: number,
    t: number,
  ): IAutoMovieMotionHumanPosture["limbs"] {
    const u: number = crossed ? share((t - descent) / HUMAN_SEATING_CROSS) : 0;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = standing(yaw)(root, {
      left: {
        x: feet.left.x + (crossing.x - feet.left.x) * u,
        y: feet.left.y + HUMAN_SEATING_CROSSED.lift * apart * Math.sin(Math.PI * u),
        z: feet.left.z + (crossing.z - feet.left.z) * u,
      },
      right: feet.right,
    });
    return u > 0 && u < 1
      ? { ...limbs, leftLeg: { ...limbs.leftLeg!, planted: false } }
      : limbs;
  }
  const lower: ReturnType<typeof prepareSitLowering> = prepareSitLowering({
    body,
    yaw: yaw0,
    turn,
    descent,
    contact,
    across,
    down: HUMAN_SEATING_DOWN * descent,
    flexed: HUMAN_SEATING_FLEXED * descent,
    peak,
    start,
    joints: relaxed,
    feet,
    legs: legsAt,
  });
  const named: IPrepareSeatedMaterialSeat | undefined =
    prepareSeatedMaterial(context, seat);
  let material: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
  let backMaterial: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
  if (named !== undefined) {
    // Bound after narrowing: the hoisted `trial` below reads it.
    const bearingSeat: IPrepareSeatedMaterialSeat = named;
    // Fit the terminal posture and its bearing before preparing descent.
    function fit(pose: typeof final): IHumanSeatingPlanFit {
      const read: ReturnType<typeof lower> = lower(pose);
      function trial(y: number): IHumanSeatingPlanTrialResult {
        const posture: IAutoMovieMotionHumanPosture = read.terminal({
          ...nominal,
          y,
        });
        return { posture, bearing: bearingSeat.bearing(posture) };
      }
      const original: IHumanSeatingPlanTrialResult = trial(nominal.y);
      if (original.bearing === undefined)
        throw prepareSeatedMaterialRefusal("seat", seat.point);
      const gap: number = original.bearing.clearance;
      const tolerance: number = HUMAN_FOOT_BEARING / 4;
      if (Math.abs(gap) <= tolerance)
        return {
          posture: original.posture,
          goal: nominal,
          material: original.bearing,
        };
      const radius: number = body.measure.thighRadius;
      const lo: number = gap > 0 ? nominal.y - radius : nominal.y;
      const hi: number = gap > 0 ? nominal.y : nominal.y + radius;
      function clearance(y: number): number {
        return trial(y).bearing?.clearance ?? 1;
      }
      const a: number = gap > 0 ? clearance(lo) : gap;
      const b: number = gap > 0 ? gap : clearance(hi);
      const y: number | undefined = humanSeatingFitHeight({
        low: { height: lo, clearance: a },
        high: { height: hi, clearance: b },
        clearance,
        tolerance: 1e-5,
      });
      if (y === undefined)
        throw prepareSeatedMaterialRefusal(
          "seat",
          seat.point,
          `seat height correction is out of reach (${a.toFixed(3)} to ${b.toFixed(3)} m clearance)`,
        );
      const fitted: IHumanSeatingPlanTrialResult = trial(y);
      if (
        fitted.bearing === undefined ||
        Math.abs(fitted.bearing.clearance) > tolerance
      )
        throw prepareSeatedMaterialRefusal("seat", seat.point);
      return {
        posture: fitted.posture,
        goal: { ...nominal, y },
        material: fitted.bearing,
      };
    }
    let seatFit: IHumanSeatingPlanFit = fit(final);
    if (back === "lean") {
      if (named.back === undefined)
        throw prepareSeatedMaterialRefusal("back", seat.backrest ?? "back");
      const backrest: NonNullable<IPrepareSeatedMaterialSeat["back"]> =
        named.back;
      function fitBack(lean: number): IHumanSeatingBackFit {
        const seat: IHumanSeatingPlanFit = fit({ ...final, pitch: -lean });
        return { seat, bearing: backrest.bearing(seat.posture) };
      }
      function gap(lean: number): number {
        return fitBack(lean).bearing?.clearance ?? 1;
      }
      const uprightFit: IHumanSeatingBackFit = fitBack(0);
      const upright: number = uprightFit.bearing?.clearance ?? 1;
      const maximum: number = 25;
      const reachFit: IHumanSeatingBackFit = fitBack(maximum);
      const reach: number = reachFit.bearing?.clearance ?? 1;
      const lean: number =
        Math.abs(upright) <= HUMAN_FOOT_BEARING / 4
          ? 0
          : upright > 0 && reach <= 0
            ? AutoMovieEngineMath.bracketedCrossing({
                f: gap,
                low: 0,
                high: maximum,
                past: (clearance: number): boolean => clearance <= 0,
                known: { low: upright, high: reach },
                tolerance: 1e-4,
              }).high
            : maximum;
      const fitted: IHumanSeatingBackFit =
        lean === 0 ? uprightFit : lean === maximum ? reachFit : fitBack(lean);
      final = { ...final, pitch: -lean };
      seatFit = fitted.seat;
      backMaterial = fitted.bearing;
      if (
        backMaterial === undefined ||
        Math.abs(backMaterial.clearance) > HUMAN_FOOT_BEARING
      )
        throw prepareSeatedMaterialRefusal("back", seat.backrest ?? "back");
    }
    goal = seatFit.goal;
    material = seatFit.material;
    admit(seat, goal, feet, final.pitch);
  }
  const lowered: (t: number, back: number) => IAutoMovieMotionHumanPosture =
    lower(final).prepare(goal);
  const rests: IStationarySeatAdmissionInputs["armrests"] = {
    yaw: seat.yaw,
    left: seat.armrests?.left,
    right: seat.armrests?.right,
  };
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    {
      part: "leftFoot",
      kind: "plant",
      start: 0,
      end: crossed ? descent / duration : 1,
      support: humanSupportFrameContact(context, "leftFoot"),
    },
    ...(crossed
      ? [
          {
            part: "leftFoot" as const,
            kind: "plant" as const,
            start: (descent + HUMAN_SEATING_CROSS) / duration,
            end: 1,
            support: humanSupportFrameContact(context, "leftFoot"),
          },
        ]
      : []),
    {
      part: "rightFoot",
      kind: "plant",
      start: 0,
      end: 1,
      support: humanSupportFrameContact(context, "rightFoot"),
    },
    {
      part: "seat",
      kind: "seat",
      start: contact / duration,
      end: 1,
      support: named?.support ?? humanSupportFrameEntered(context),
      ...(material === undefined ? {} : { material }),
    },
  ];
  if (backMaterial !== undefined && named?.back !== undefined)
    contacts.push({
      part: "back",
      kind: "bear",
      region: "upperBack",
      start: descent / duration,
      end: 1,
      support: named.back.support,
      material: backMaterial,
      load: 0,
    });

  // Each hand that has an armrest bears on it from contact, with the seat.
  for (const side of ["left", "right"] as const)
    if (rests[side] !== undefined)
      contacts.push({
        part: `${side}Hand`,
        kind: "plant",
        start: contact / duration,
        end: 1,
        support: humanSupportFrameEntered(context),
      });
  // The body lowered over its feet and onto the seat, its arms hanging and
  // its fingers straightening as each hand comes to rest.
  // After the hands have arrived and any ankle crossing has completed,
  // the planted lower body is the delivered seat key for the entire hold.
  function settled(t: number): boolean {
    return t >= descent && (!crossed || (t - descent) / HUMAN_SEATING_CROSS >= 1);
  }
  const seatedKey: IAutoMovieMotionHumanPosture | undefined = settled(duration)
    ? lowered(duration, 1)
    : undefined;
  const base: NonNullable<IAutoMovieMotionHumanActionPlan["base"]> = {
    kind: "seated",
    seat,
  };
  function unbraced(side: AutoMovieHumanSide): boolean {
    return rests[side] === undefined;
  }
  const optionalThighs: boolean = unbraced("left") || unbraced("right");
  const hands: ReturnType<typeof prepareSitHands> = prepareSitHands(body);
  // Both arm plans use the same lowering and the same prescribed leg seeds.
  // Share these exact times during composition, then sample afresh on playback.
  let supportReads: Map<number, IAutoMovieMotionHumanPosture> | undefined =
    optionalThighs ? new Map() : undefined;
  function supportAt(t: number): IAutoMovieMotionHumanPosture {
    const prior: IAutoMovieMotionHumanPosture | undefined =
      supportReads?.get(t);
    if (prior !== undefined) return prior;
    // `spans.legs` copies on write, so the shared key is read, never mutated —
    // and a deep clone could not carry a goal family's readers.
    const support: IAutoMovieMotionHumanPosture = spans.legs(
      seatedKey !== undefined && settled(t) ? seatedKey : lowered(t, travel(t)),
      t,
    );
    supportReads?.set(t, support);
    return support;
  }
  function lowering(hanging: boolean): IAutoMovieMotionHumanActionPlan {
    return {
      end: duration,
      events: [
        { name: "commit", time: contact },
        { name: "seatContact", time: contact },
        { name: "seated", time: descent },
      ],
      contacts,
      contact: "seatContact",
      base,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const clamped: number = Math.min(duration, Math.max(0, t));
        return hands(supportAt(clamped), (side: AutoMovieHumanSide): number =>
          hanging && unbraced(side) ? 0 : spans[side].progress(clamped),
        );
      },
    };
  }

  // Each hand is brought to its rest and the arm's path is the trajectory
  // planner's (`humanArmCarryCarried` over a span): a hand with
  // an armrest is brought onto it as the seat takes the body, where the
  // lowered shoulder is nearest it; a hand with none hangs while the thighs come up under it and
  // is laid on its thigh from contact to seated.
  const { root: palmRoot, limbs: _limbs, ...palm }: IAutoMovieMotionHumanPosture =
    context.entry.posture;
  const palms: ReturnType<typeof prepareSeatedPalms> | undefined =
    optionalThighs
      ? prepareSeatedPalms(body, { ...palm, root: palmRoot, limbs: {} })
      : undefined;

  // Both thigh goals read their own shoulder and leg from the same prefix.
  // The paired reader places those bones once when the group asks for both.
  const bothThighs: ReturnType<typeof seatedHandsPrepareHands> | undefined =
    unbraced("left") && unbraced("right")
      ? seatedHandsPrepareHands(body, undefined, palms)
      : undefined;
  let thighSample: IHumanSeatingThighSample | undefined;

  function armrest(side: AutoMovieHumanSide): HumanSeatingArmGoal | undefined {
    const point: IAutoMovieVector3 | undefined = rests[side];
    return point === undefined
      ? undefined
      : seatedHandsPrepareArmrest(body, side, point, rests.yaw);
  }
  function arm(
    side: AutoMovieHumanSide,
    together: IAutoMovieMotionHumanArmPlanned.ITogether,
    readHangingBase?: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose,
    played?: IAutoMovieMotionHumanArmTrajectory.Played,
    retain?: (played: IAutoMovieMotionHumanArmTrajectory.Played) => void,
  ): IAutoMovieMotionHumanPrimitive {
    const rest: HumanSeatingArmGoal | undefined = armrests[side];
    const free: boolean = readHangingBase !== undefined && rest === undefined;
    const braced: ISitHandSpansHand = spans[side];
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = free
      ? { start: 0, ready: contact, relax: duration, end: duration }
      : braced.span;
    const progress: (t: number) => number = free
      ? prepareProgress(span)
      : braced.progress;
    // The goal the arm solves to, prepared for the one way this hand rests.
    let goal: HumanSeatingArmGoal;
    if (rest !== undefined) goal = rest;
    else if (readHangingBase === undefined) {
      let laid: ReturnType<typeof seatedHandsPrepareHands> | undefined;
      goal = (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieHumanLimbGoal => {
        let arms: IAutoMovieMotionHumanPosture["limbs"];
        if (bothThighs !== undefined && supportReads !== undefined) {
          if (thighSample?.posture !== posture)
            thighSample = { posture, goals: bothThighs(posture) };
          arms = thighSample.goals;
        } else {
          laid ??= seatedHandsPrepareHands(body, side, palms);
          arms = laid(posture);
        }
        return (side === "left" ? arms.leftArm : arms.rightArm)!;
      };
    } else {
      const bones: readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone] =
        side === "left"
          ? ["leftHand", "leftLowerArm"]
          : ["rightHand", "rightLowerArm"];
      const handIndex: number = AutoMovieEngineBoneIndex[bones[0]];
      const lowerArmIndex: number = AutoMovieEngineBoneIndex[bones[1]];
      const swing: ReturnType<typeof prepareHumanArmSwing> =
        prepareHumanArmSwing(body, [side]);
      const resolve: ReturnType<typeof prepareResolveHumanPosture> =
        prepareResolveHumanPosture(body, bones);
      const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
        body,
        bones,
      );
      goal = (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieHumanLimbGoal => {
        const resolved: IAutoMovieResolvedBones = read(
          resolve(swing(posture, readHangingBase(posture))).pose,
        );
        const hand: IAutoMovieResolvedBone = resolved[handIndex]!;
        return {
          point: hand.worldPosition,
          bend: resolved[lowerArmIndex]!.worldPosition,
          rotation: hand.worldRotation,
        };
      };
    }
    return humanArmCarryCarried(
      {
        body,
        side,
        start: 0,
        end: duration,
        rest: enteredArms[side],
        weight: progress,
        goal,
        span,
        together,
      },
      undefined,
      undefined,
      played === undefined ? undefined : () => played,
      retain,
    );
  }

  const { clock, window, travel }: ReturnType<typeof prepareSitBalance> =
    prepareSitBalance({
      context,
      start,
      goal,
      yaw0,
      across,
      contact,
      descent,
      duration,
      prefix,
      lowered,
    });

  // The legs planned once over the sit, and when each hand leaves its hang
  // and rests on the thighs they place (`sitHandSpans`).
  const entryPose: IAutoMoviePose = context.entry.pose;
  const spans: ISitHandSpansSpans = prepareSitHandSpans({
    body,
    lowered: (t: number): IAutoMovieMotionHumanPosture => lowered(t, travel(t)),
    entry: entryPose,
    armrest: (side: AutoMovieHumanSide): boolean => !unbraced(side),
    contact,
    descent,
    duration,
    reaching: HUMAN_SEATING_REACHING,
  });
  const armrests: Readonly<Record<AutoMovieHumanSide, HumanSeatingArmGoal | undefined>> = {
    left: armrest("left"),
    right: armrest("right"),
  };
  const enteredArms: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
  > = {
    left: prepareHumanArmAnglesAngles("left")(entryPose),
    right: prepareHumanArmAnglesAngles("right")(entryPose),
  };
  const supports: IAutoMovieMotionHumanContactWindow["support"][] = contacts.map(
    ({ support }: IAutoMovieMotionHumanContactWindow): IAutoMovieMotionHumanContactWindow["support"] =>
      support,
  );
  const stage: ReturnType<NonNullable<typeof admission>> =
    admission !== undefined &&
    context.carrier === undefined &&
    context.stops === undefined &&
    seat.carrier === undefined &&
    adjusted === undefined &&
    window === null &&
    supports.every(
      (
        support: IAutoMovieMotionHumanContactWindow["support"],
      ): support is IStationarySeatAdmissionInputs["supports"][number] =>
        support?.kind === "ground",
    )
      ? admission(body, {
          clock: {
            descent,
            contact,
            duration,
            stretches: timing === undefined,
            tempo: context.tempo,
          },
          lowering: {
            start,
            goal,
            feet,
            crossing,
            crossed,
            yaw: yaw0,
            turn,
            peak,
            final,
          },
          supports,
          armrests: rests,
          pose: entryPose,
          palm,
        })
      : undefined;
  function compose(
    hanging: boolean,
    replay?: IStationarySeatAdmissionPath["arms"],
  ): IAutoMovieMotionHumanActionPlan {
    const together: IAutoMovieMotionHumanArmPlanned.ITogether =
      humanArmPlannedTogether(
        context.handover,
        timing === undefined,
        context.tempo,
      );
    // Each free arm tests its own clearance against the original posture.
    // Both tests can start from the same resolved pose of that prefix.
    const readHangingBase: ReturnType<typeof prepareHangingBase> | undefined =
      hanging ? prepareHangingBase() : undefined;
    const paths: Partial<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmTrajectory.Played>
    > = {};
    function retain(
      side: AutoMovieHumanSide,
    ): ((played: IAutoMovieMotionHumanArmTrajectory.Played) => void) | undefined {
      if (stage === undefined || replay !== undefined) return undefined;
      return (played: IAutoMovieMotionHumanArmTrajectory.Played): void => {
        paths[side] = played;
      };
    }
    const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
      base: lowering(hanging),
      clock,
      primitives: [
        arm("left", together, readHangingBase, replay?.left, retain("left")),
        arm("right", together, readHangingBase, replay?.right, retain("right")),
      ],
      contact: "seatContact",
    });
    if (replay !== undefined) stage?.remember({ hanging, arms: replay });
    else if (paths.left !== undefined && paths.right !== undefined)
      stage?.remember({
        hanging,
        arms: { left: paths.left, right: paths.right },
      });
    return plan;
  }

  function prepareHangingBase(): (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMoviePose {
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    let last: IHumanSeatingHangingBase | undefined;
    return (posture: IAutoMovieMotionHumanPosture): IAutoMoviePose => {
      if (last?.posture !== posture)
        last = { posture, pose: resolve(posture).pose };
      return last.pose;
    };
  }
  let composed: IAutoMovieMotionHumanActionPlan;
  try {
    const earlier: IStationarySeatAdmissionPath | undefined = stage?.earlier;
    // The optional attempt reserved a group before the hanging path did.
    if (earlier?.hanging === true) context.handover!.next();
    composed =
      earlier === undefined
        ? compose(false)
        : compose(earlier.hanging, earlier.arms);
  } catch (error: unknown) {
    if (
      !(error instanceof AutoMovieMotionHumanRefusal) ||
      error.kind !== "reach" ||
      (error.axis !== "region" && error.axis !== "duration") ||
      !optionalThighs
    )
      throw error;
    // An optional thigh rest can obstruct or outpace the descent. Try the
    // cleared hanging wrists on the same clock, keeping every armrest goal.
    composed = compose(true);
  } finally {
    supportReads = undefined;
    thighSample = undefined;
  }
  // The balance window was measured on the clock that includes the steps.
  const physics: ReturnType<typeof humanPhysicsDeclared> =
    humanPhysicsDeclared(context.params, window);
  // A seat on a prop that may move carries the sit with it (`sitCarried`).
  return sitCarried(
    context,
    seat,
    mapHumanActionPlan(
      adjusted === undefined
        ? composed
        : prepareSitWorkingFeetPrepend(adjusted.prefix, composed),
      (plan: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan =>
        ({ ...plan, base, ...physics }),
    ),
  );
}
