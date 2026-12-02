import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanSit,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStandFeet } from "../../compose/locomotion/standFeet";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { humanArmPlannedTogether } from "../../compose/internal/AutoMovieMotionHumanArmPlanned";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionManner } from "../../compose/internal/motionManner";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HumanMountOn } from "../../lexicon/internal/HumanMountOn";
import { prepareHumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { mapHumanActionPlan } from "../prepared/mapHumanActionPlan";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareSeatedMaterial } from "../../everyday/internal/prepareSeatedMaterial";
import { prepareSeatedPalms } from "../../everyday/internal/prepareSeatedPalms";
import { prepareSitBalance } from "../../everyday/internal/prepareSitBalance";
import { prepareSitLowering } from "../../everyday/internal/prepareSitLowering";
import { prepareSitWorkingFeet } from "../../everyday/internal/prepareSitWorkingFeet";
import { seated } from "../../everyday/internal/seated";
import { seatedHands } from "../../everyday/internal/seatedHands";
import { seatedTrajectory } from "../../everyday/internal/seatedTrajectory";
import { sitCarried } from "../../everyday/internal/sitCarried";
import { prepareSitHandSpans, sitHandSpans } from "../../everyday/internal/sitHandSpans";
import { prepareSitHands } from "../../everyday/internal/sitHands";
import { sitPlace } from "../../everyday/internal/sitPlace";
import { prepareStandingLegs } from "../../compose/locomotion/prepareStandingLegs";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";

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
export namespace HumanSeating {
  /*
   * Seconds the left foot takes to cross over the right ankle once seated
   * (provisional).
   */
  export const CROSS: number = 0.6;

  /*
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
    const body: IAutoMovieMotionHumanBody = context.body;
    const seat: IAutoMovieMotionHumanSeated.ISeat = context.params.seat;
    // The seat's height is measured from the floor the feet stand on, a
    // boat's or a stage's as well as the ground.
    const under: number = HumanSupportFrame.floor(body, context.entry);
    seated.check(body, seat, under);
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
    const turn: number = sitPlace.turn(seat.yaw - context.entry.posture.yaw);
    if (Math.abs(turn) > FACING)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "seat",
        value: turn,
        feasible: {
          kind: "range",
          minimum: -FACING,
          maximum: FACING,
          unit: "degrees",
        },
        reason: `stands ${turn.toFixed(1)} degrees off the seat's heading; turn to within ${FACING} degrees of facing away from the seat first`,
        fix: `turn to within ${FACING} degrees of facing away from the seat first, or turn the seat`,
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
    if (seated.high(body, seat, under) || seat.astride === true)
      return HumanMountOn.plan(
        context,
        seat,
        sitPlace.BACKS[back],
        turn,
        under,
        timing,
      );
    // The feet stand on that floor.
    const entered: Record<AutoMovieHumanSide, IAutoMovieVector3> =
      prepareStandFeet(body)(context.entry, context.entry.posture.yaw).flat;
    const nominal: IAutoMovieVector3 = seated.point(body, seat);
    let goal: IAutoMovieVector3 = nominal;
    let final: (typeof sitPlace.BACKS)[typeof back] = sitPlace.BACKS[back];
    const relaxed: IAutoMovieMotionHumanPosture["joints"] = {
      ...body.relaxed,
      ...body.upright.joints,
    };
    const adjusted: ReturnType<typeof prepareSitWorkingFeet> =
      prepareSitWorkingFeet(context, entered, goal, final.pitch, relaxed);
    const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> =
      adjusted?.feet ?? entered;
    const admit: ReturnType<typeof sitPlace.prepareReach> =
      sitPlace.prepareReach(body);
    admit(seat, goal, feet, final.pitch);

    const r: number = seated.ratio(body, seat, under);
    const prefix: number = adjusted?.prefix.end ?? 0;
    const descent: number =
      timing === undefined
        ? seatedTrajectory.descent(r) *
          motionManner(context, context.params.manner).tempo
        : timing.seated - prefix;
    const peak: number = seatedTrajectory.flexion(r);
    const contact: number =
      timing?.contact === undefined ? CONTACT * descent : timing.contact - prefix;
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
        admitCommit(contact + prefix, timing.commit);
    }
    const across: number = ACROSS * descent;
    const hold: number =
      timing === undefined ? (context.params.hold ?? 1) : timing.end - timing.seated;
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    const duration: number = descent + hold;
    const yaw0: number = context.entry.posture.yaw;
    const start: IAutoMovieVector3 = seated.prepareSocket(body)(
      adjusted?.entry ?? context.entry.posture,
    );

    // Crossed at the ankles: once seated the left foot lifts and is set down ahead of the right ankle and across it, by shares of the feet's own spacing at rest (provisional).
    const crossed: boolean = context.params.legs === "crossed";
    if (crossed)
      AutoMovieMotionHumanRefusal.Bound.least("hold", hold, CROSS, "s");
    const apart: number = Math.abs(
      body.rest[AutoMovieEngineBoneIndex.leftFoot]!.x - body.rest[AutoMovieEngineBoneIndex.rightFoot]!.x,
    );
    const crossing: IAutoMovieVector3 = {
      x:
        feet.right.x +
        CROSSED.ahead * apart * Math.sin((seat.yaw * Math.PI) / 180) -
        CROSSED.over * apart * Math.cos((seat.yaw * Math.PI) / 180),
      y: feet.left.y,
      z:
        feet.right.z +
        CROSSED.ahead * apart * Math.cos((seat.yaw * Math.PI) / 180) +
        CROSSED.over * apart * Math.sin((seat.yaw * Math.PI) / 180),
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
      const u: number = crossed ? share((t - descent) / CROSS) : 0;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = standing(yaw)(root, {
        left: {
          x: feet.left.x + (crossing.x - feet.left.x) * u,
          y: feet.left.y + CROSSED.lift * apart * Math.sin(Math.PI * u),
          z: feet.left.z + (crossing.z - feet.left.z) * u,
        },
        right: feet.right,
      });
      return u > 0 && u < 1
        ? { ...limbs, leftLeg: { ...limbs.leftLeg!, planted: false } }
        : limbs;
    }
    function lower(
      target: IAutoMovieVector3,
      finish: typeof final,
    ): ReturnType<typeof prepareSitLowering> {
      return prepareSitLowering({
        body,
        yaw: yaw0,
        turn,
        descent,
        contact,
        across,
        down: DOWN * descent,
        flexed: FLEXED * descent,
        peak,
        start,
        goal: target,
        joints: relaxed,
        final: finish,
        feet,
        legs: legsAt,
      });
    }
    let lowered: ReturnType<typeof prepareSitLowering> = lower(goal, final);
    const named: prepareSeatedMaterial.ISeat | undefined =
      prepareSeatedMaterial(context, seat);
    let material: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
    let backMaterial: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
    if (named !== undefined) {
      // Bound after narrowing: the hoisted `trial` below reads it.
      const bearingSeat: prepareSeatedMaterial.ISeat = named;
      // The lowering that rests on the seat with the back at a pose, with the
      // seat point and the seat's bearing it was fitted to.
      function fit(pose: typeof final): IPlanFit {
        function trial(y: number): IPlanTrialResult {
          const trajectory: ReturnType<typeof prepareSitLowering> = lower(
            { ...nominal, y },
            pose,
          );
          return { trajectory, bearing: bearingSeat.bearing(trajectory(descent, 1)) };
        }
        const original: ReturnType<typeof trial> = trial(nominal.y);
        if (original.bearing === undefined)
          throw prepareSeatedMaterial.refusal("seat", seat.point);
        const gap: number = original.bearing.clearance;
        const tolerance: number = HUMAN_FOOT_BEARING / 4;
        if (Math.abs(gap) <= tolerance)
          return {
            trajectory: original.trajectory,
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
        const y: number | undefined = fitHeight({
          low: { height: lo, clearance: a },
          high: { height: hi, clearance: b },
          clearance,
          tolerance: 1e-5,
        });
        if (y === undefined)
          throw prepareSeatedMaterial.refusal(
            "seat",
            seat.point,
            `seat height correction is out of reach (${a.toFixed(3)} to ${b.toFixed(3)} m clearance)`,
          );
        const fitted: ReturnType<typeof trial> = trial(y);
        if (
          fitted.bearing === undefined ||
          Math.abs(fitted.bearing.clearance) > tolerance
        )
          throw prepareSeatedMaterial.refusal("seat", seat.point);
        return {
          trajectory: fitted.trajectory,
          goal: { ...nominal, y },
          material: fitted.bearing,
        };
      }
      let seatFit: IPlanFit = fit(final);
      lowered = seatFit.trajectory;
      if (back === "lean") {
        if (named.back === undefined)
          throw prepareSeatedMaterial.refusal("back", seat.backrest ?? "back");
        const backrest: NonNullable<prepareSeatedMaterial.ISeat["back"]> =
          named.back;
        function gap(lean: number): number {
          return (
            backrest.bearing(
              fit({ ...final, pitch: -lean }).trajectory(descent, 1),
            )?.clearance ?? 1
          );
        }
        const upright: number = gap(0);
        const maximum: number = 25;
        const reach: number = gap(maximum);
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
        final = { ...final, pitch: -lean };
        seatFit = fit(final);
        lowered = seatFit.trajectory;
        backMaterial = backrest.bearing(lowered(descent, 1));
        if (
          backMaterial === undefined ||
          Math.abs(backMaterial.clearance) > HUMAN_FOOT_BEARING
        )
          throw prepareSeatedMaterial.refusal("back", seat.backrest ?? "back");
      }
      goal = seatFit.goal;
      material = seatFit.material;
      admit(seat, goal, feet, final.pitch);
    }
    const contacts: IAutoMovieMotionHumanContactWindow[] = [
      {
        part: "leftFoot",
        kind: "plant",
        start: 0,
        end: crossed ? descent / duration : 1,
        support: HumanSupportFrame.contact(context, "leftFoot"),
      },
      ...(crossed
        ? [
            {
              part: "leftFoot" as const,
              kind: "plant" as const,
              start: (descent + CROSS) / duration,
              end: 1,
              support: HumanSupportFrame.contact(context, "leftFoot"),
            },
          ]
        : []),
      {
        part: "rightFoot",
        kind: "plant",
        start: 0,
        end: 1,
        support: HumanSupportFrame.contact(context, "rightFoot"),
      },
      {
        part: "seat",
        kind: "seat",
        start: contact / duration,
        end: 1,
        support: named?.support ?? HumanSupportFrame.entered(context),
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
      if (seat.armrests?.[side] !== undefined)
        contacts.push({
          part: `${side}Hand`,
          kind: "plant",
          start: contact / duration,
          end: 1,
          support: HumanSupportFrame.entered(context),
        });
    // The body lowered over its feet and onto the seat, its arms hanging and
    // its fingers straightening as each hand comes to rest.
    // After the hands have arrived and any ankle crossing has completed,
    // the planted lower body is the delivered seat key for the entire hold.
    function settled(t: number): boolean {
      return t >= descent && (!crossed || (t - descent) / CROSS >= 1);
    }
    const seatedKey: IAutoMovieMotionHumanPosture | undefined = settled(
      duration,
    )
      ? lowered(duration, 1)
      : undefined;
    const base: NonNullable<IAutoMovieMotionHumanActionPlan["base"]> = {
      kind: "seated",
      seat,
    };
    function unbraced(side: AutoMovieHumanSide): boolean {
      return seat.armrests?.[side] === undefined;
    }
    const hands: ReturnType<typeof prepareSitHands> = prepareSitHands(body);
    function lowering(hanging: boolean): IAutoMovieMotionHumanActionPlan {
      return {
        end: duration,
        events: [
          { name: "commit", ratio: contact / duration },
          { name: "seatContact", ratio: contact / duration },
          { name: "seated", ratio: descent / duration },
        ],
        contacts,
        contact: "seatContact",
        base,
        posture: (t: number): IAutoMovieMotionHumanPosture => {
          const clamped: number = Math.min(duration, Math.max(0, t));
          // The legs at the sit's own trajectory (`prepareSitHandSpans`).
          return spans.legs(
            hands(
              seatedKey !== undefined && settled(clamped)
                ? structuredClone(seatedKey)
                : lowered(clamped, travel(clamped)),
              (side: AutoMovieHumanSide): number =>
                hanging && unbraced(side)
                  ? 0
                  : (side === "left" ? spans.left : spans.right).progress(
                      clamped,
                    ),
            ),
            clamped,
          );
        },
      };
    }

    // Each hand is brought to its rest and the arm's path is the trajectory
    // planner's (`humanArmCarryCarried` over a span): a hand with
    // an armrest is brought onto it as the seat takes the body, where the
    // lowered shoulder is nearest it; a hand with none hangs while the thighs come up under it and
    // is laid on its thigh from contact to seated.
    const palms: ReturnType<typeof prepareSeatedPalms> | undefined =
      unbraced("left") || unbraced("right")
        ? prepareSeatedPalms(body, context.entry.posture)
        : undefined;
    function arm(
      side: AutoMovieHumanSide,
      together: IAutoMovieMotionHumanArmPlanned.ITogether,
      hanging: boolean,
    ): IAutoMovieMotionHumanPrimitive {
      const rest: IAutoMovieVector3 | undefined = seat.armrests?.[side];
      const free: boolean = hanging && rest === undefined;
      const braced: sitHandSpans.IHand =
        side === "left" ? spans.left : spans.right;
      const span: IAutoMovieMotionHumanArmPlanned.ISpan = free
        ? { start: 0, ready: contact, relax: duration, end: duration }
        : braced.span;
      const progress: (t: number) => number = free
        ? sitHandSpans.prepareProgress(span)
        : braced.progress;
      const handIndex: number =
        side === "left"
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand;
      const lowerArmIndex: number =
        side === "left"
          ? AutoMovieEngineBoneIndex.leftLowerArm
          : AutoMovieEngineBoneIndex.rightLowerArm;
      // The goal the arm solves to, prepared for the one way this hand rests.
      let goal: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal;
      if (rest !== undefined)
        goal = seatedHands.prepareArmrest(body, side, rest, seat.yaw);
      else if (!free) {
        const laid: ReturnType<typeof seatedHands.prepareHands> =
          seatedHands.prepareHands(body, side, palms);
        goal = (
          posture: IAutoMovieMotionHumanPosture,
        ): IAutoMovieHumanLimbGoal => {
          const arms: IAutoMovieMotionHumanPosture["limbs"] = laid(posture);
          return (side === "left" ? arms.leftArm : arms.rightArm)!;
        };
      } else {
        const bones: readonly AutoMovieHumanoidBone[] =
          side === "left"
            ? ["leftHand", "leftLowerArm"]
            : ["rightHand", "rightLowerArm"];
        const swing: ReturnType<typeof prepareHumanArmSwing> =
          prepareHumanArmSwing(body, [side]);
        const resolve: ReturnType<typeof prepareResolveHumanPosture> =
          prepareResolveHumanPosture(body);
        const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
          body,
          bones,
        );
        goal = (
          posture: IAutoMovieMotionHumanPosture,
        ): IAutoMovieHumanLimbGoal => {
          const resolved: IAutoMovieResolvedBones = read(
            resolve(swing(posture)).pose,
          );
          const hand: IAutoMovieResolvedBone = resolved[handIndex]!;
          return {
            point: hand.worldPosition,
            bend: resolved[lowerArmIndex]!.worldPosition,
            rotation: hand.worldRotation,
          };
        };
      }
      return humanArmCarryCarried({
        body,
        side,
        start: 0,
        end: duration,
        rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
        weight: progress,
        goal,
        span,
        together,
      });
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
    const spans: sitHandSpans.ISpans = prepareSitHandSpans({
      body,
      lowered: (t: number): IAutoMovieMotionHumanPosture =>
        lowered(t, travel(t)),
      entry: context.entry.pose,
      armrest: (side: AutoMovieHumanSide): boolean =>
        seat.armrests?.[side] !== undefined,
      contact,
      descent,
      duration,
      reaching: REACHING,
    });
    function compose(hanging: boolean): IAutoMovieMotionHumanActionPlan {
      const together: IAutoMovieMotionHumanArmPlanned.ITogether =
        humanArmPlannedTogether(
          context.handover,
          true,
          context.tempo,
        );
      return composeMotionHumanAction({
        base: lowering(hanging),
        clock,
        primitives: [
          arm("left", together, hanging),
          arm("right", together, hanging),
        ],
        contact: "seatContact",
      });
    }
    let composed: IAutoMovieMotionHumanActionPlan;
    try {
      composed = compose(false);
    } catch (error: unknown) {
      if (
        !(error instanceof AutoMovieMotionHumanRefusal) ||
        error.kind !== "reach" ||
        error.axis !== "region" ||
        (!unbraced("left") && !unbraced("right"))
      )
        throw error;
      // Thigh contact was a choice of this law. Plan the unbraced arms at
      // their cleared hanging wrists and certify that trajectory with the same
      // arm planner. Explicit armrest goals still participate in the solve.
      composed = compose(true);
    }
    // The balance window was measured on the clock that includes the steps.
    const physics: ReturnType<typeof HumanPhysics.declared> =
      HumanPhysics.declared(context.params, window);
    // A seat on a prop that may move carries the sit with it (`sitCarried`).
    return sitCarried(
      context,
      seat,
      mapHumanActionPlan(
        adjusted === undefined
          ? composed
          : prepareSitWorkingFeet.prepend(adjusted.prefix, composed),
        (plan: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan =>
          ({ ...plan, base, ...physics }),
      ),
    );
  }

  /** The upper trial at a signed crossing of the pelvis bearing height. */
  export function fitHeight(
    props: IAutoMovieMotionHumanBase.ISeatHeight,
  ): number | undefined {
    const { low, high }: IAutoMovieMotionHumanBase.ISeatHeight = props;
    if (!(low.clearance <= 0 && high.clearance > 0)) return undefined;
    return AutoMovieEngineMath.bracketedCrossing({
      f: props.clearance,
      low: low.height,
      high: high.height,
      known: { low: low.clearance, high: high.clearance },
      past: (clearance: number): boolean => clearance > 0,
      tolerance: props.tolerance,
    }).high;
  }

  /** Natural low-seat timing from the support height and performer. */
  export function measure(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IMeasureSit,
  ): IAutoMovieMotionHumanBase.ISitMeasure {
    const floor: number = HumanSupportFrame.floor(context.body, context.entry);
    const ratio: number = seated.ratio(context.body, props.seat, floor);
    return {
      descent:
        seatedTrajectory.descent(ratio) *
        motionManner(context, props.manner).tempo,
      contact: CONTACT,
      across: ACROSS,
      cross: CROSS,
    };
  }

  function admitCommit(contact: number, commit: number): void {
    if (!(Math.abs(contact - commit) <= 1e-9))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "commit",
        value: commit,
        reason: "a low seat commits when the seat takes the body",
        fix: "place commit at seatContact",
      });
  }

  /*
   * Largest heading difference from the seat's at which a sit starts, degrees
   * (provisional: a small turn the descent absorbs).
   */
  const FACING: number = 20;

  /*
   * Shares of the descent: the seat takes the body at `CONTACT`, the socket
   * travels back over `ACROSS`, comes down from `DOWN` and the trunk peaks by
   * `FLEXED` (provisional, as the namespace states).
   */
  const CONTACT: number = 0.75;

  /*
   * See `CONTACT`.
   */
  const ACROSS: number = 0.7;

  /*
   * See `CONTACT`.
   */
  const DOWN: number = 0.1;

  /*
   * See `CONTACT`.
   */
  const FLEXED: number = 0.45;

  /*
   * The share of the descent at which a hand leaves for its armrest
   * (provisional).
   */
  const REACHING: number = 0.2;

  /*
   * Where the crossed left foot sets down, by shares of the feet's rest
   * spacing: `ahead` of the right ankle, `over` across it, and the `lift` of
   * its swing (provisional).
   */
  const CROSSED: Readonly<Record<CROSSEDEntryItem, number>> = {
    ahead: 0.6,
    over: 0.4,
    lift: 0.3,
  };

  interface IPlanTrialResult {
    trajectory: ReturnType<typeof prepareSitLowering>;
    bearing: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
  }

  interface IPlanFit {
    trajectory: ReturnType<typeof prepareSitLowering>;
    goal: IAutoMovieVector3;
    material: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
  }
}

/*
 * The alternatives of `CROSSEDEntryItem`'s site.
 */
type CROSSEDEntryItem = "ahead" | "over" | "lift";
