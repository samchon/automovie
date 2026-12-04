import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanHandrimStroke,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMotionIntervalProgress } from "../../../compose/internal/prepareMotionIntervalProgress";
import { seated } from "../../../everyday/internal/seated";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../../../perform/AutoMovieMotionHumanObject";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";
import {
  handrimMaterialTransferRate,
  prepareHandrimMaterialTransferAdvance,
} from "./HandrimMaterialTransfer";
import {
  prepareHumanHandrimStrokeDataCarry,
  type IHumanHandrimStrokeDataGrip,
} from "./HumanHandrimStrokeData";
import {
  HUMAN_HANDRIM_STROKE_FORM_SIDES,
  HUMAN_HANDRIM_STROKE_FORM_CONTACT_GAP,
  HUMAN_HANDRIM_STROKE_FORM_SEAT_HEADING_GAP,
  HUMAN_HANDRIM_STROKE_FORM_RIM_RATE_INTERVAL,
  HUMAN_HANDRIM_STROKE_FORM_PUSH_INTERVALS,
} from "./HumanHandrimStrokeForm";
import { HumanHandrimStrokeRefuseRim } from "./HumanHandrimStrokeRefuseRim";
import { prepareHumanMountRiderClosed, prepareHumanMountRiderHold } from "../../rider-placement/mount-transfers/HumanMountRider";
import { humanRideRide } from "../../rider-placement/riding/HumanRide";
import type {
  WorkingSeatRidePlan,
  IWorkingSeatRidePlanPlan,
  IWorkingSeatRidePlanWritten,
} from "../../rider-placement/equestrian/WorkingSeatRidePlan";
import {
  humanHandrimStrokePhases,
  type IHumanHandrimStrokePhasesPhases,
} from "./humanHandrimStrokePhases";

/*
 * One single-handed or bilateral handrim engagement over a seated ride.
 * Register the law and give the chair a circumferential contact reader, such as
 * a rim riding its wheel's spin. The hands approach, follow the rotating rim
 * points until release, and recover outward to the carried seated pose. Wheel
 * travel is supplied by the authored trajectory.
 *
 * The contact and recovery phases follow the arcing path documented in Slowik
 * et al. (2015), Figure 1 and Table 1,
 * https://pmc.ncbi.nlm.nih.gov/articles/PMC4631660/#T1 . The recovery clearance
 * is a staging dimension of one rider hand length. The wrist enters and leaves
 * at the rim's tangential rate, estimated from the material point inside the
 * grip window, then blends to the seated pose. The law checks seat alignment,
 * active wheel sides and solved wrists at nine points through the push before
 * publishing contact windows. Chénier et al. (2022),
 * https://pubmed.ncbi.nlm.nih.gov/34915435/, also measured asymmetric
 * propulsion during wheelchair basketball dribbles.
 *
 * The three phases last the author's `approach`, `push` and `recovery` seconds;
 * no natural value is defined (provisional: no wheelchair-propulsion timing
 * study was read); pushing a manual wheelchair.
 */
export const HumanHandrimStroke: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHandrimStroke> =
  {
    name: "handrimStroke",
    interrupts: {},
    yields: ["head"],
    plan: planHumanHandrimStroke,
  };

/*
 * One single-handed or bilateral handrim engagement over a seated ride.
 * Register the law and give the chair a circumferential contact reader, such as
 * a rim riding its wheel's spin. The hands approach, follow the rotating rim
 * points until release, and recover outward to the carried seated pose. Wheel
 * travel is supplied by the authored trajectory.
 *
 * The contact and recovery phases follow the arcing path documented in Slowik
 * et al. (2015), Figure 1 and Table 1,
 * https://pmc.ncbi.nlm.nih.gov/articles/PMC4631660/#T1 . The recovery clearance
 * is a staging dimension of one rider hand length. The wrist enters and leaves
 * at the rim's tangential rate, estimated from the material point inside the
 * grip window, then blends to the seated pose. The law checks seat alignment,
 * active wheel sides and solved wrists at nine points through the push before
 * publishing contact windows. Chénier et al. (2022),
 * https://pubmed.ncbi.nlm.nih.gov/34915435/, also measured asymmetric
 * propulsion during wheelchair basketball dribbles.
 *
 * The three phases last the author's `approach`, `push` and `recovery` seconds;
 * no natural value is defined (provisional: no wheelchair-propulsion timing
 * study was read); pushing a manual wheelchair.
 */
function planHumanHandrimStroke(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandrimStroke>,
): IAutoMovieMotionHumanActionPlan {
  const {
    on,
    rims,
    hand: side,
    approach,
    push,
    recovery,
  }: IAutoMovieMotionHumanHandrimStroke = context.params;
  const phases: IHumanHandrimStrokePhasesPhases = humanHandrimStrokePhases(
    context.params,
  );
  const { release, end } = phases;

  const chair: IAutoMovieMotionHumanPropReader = context.prop(on);
  if (chair.prop.motion === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: on,
      feasible: null,
      reason: "a handrim stroke follows a chair on a declared trajectory",
      fix: "bind the chair's trajectory as the prop motion",
    });
  const { postureWithFrame, ...base }: IWorkingSeatRidePlanPlan =
    humanRideRide.plan({
      ...context,
      params: { on, duration: end },
    });
  const active: readonly AutoMovieHumanSide[] =
    side === undefined ? HUMAN_HANDRIM_STROKE_FORM_SIDES : [side];
  if (side === undefined && rims?.left === rims?.right)
    HumanHandrimStrokeRefuseRim(on, rims?.right ?? "", "right");
  const wheels: IRim[] = active.map((side: AutoMovieHumanSide): IRim => {
    const rim: string = side === "left" ? rims?.left : rims?.right;
    const geometry: IAutoMovieAffordance | undefined =
      chair.prop.affordances?.find(
        (part: IAutoMovieAffordance): boolean =>
          part.id === rim && part.kind === "wheel",
      );
    const radius: number | undefined = geometry?.radius;
    if (geometry === undefined || radius === undefined || radius <= 0)
      return HumanHandrimStrokeRefuseRim(on, rim, side);
    return { side, rim, geometry, radius };
  });

  const chairSeat: ReturnType<
    ReturnType<typeof AutoMovieMotionHumanObject.prepareSeat>
  > = AutoMovieMotionHumanObject.prepareSeat({
    affordances: chair.prop.affordances ?? [],
  })(chair.frame(context.offset));
  const support: IAutoMovieMotionHumanContactWindow.ISupport | undefined =
    context.entry.supports.find(
      (entry: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        entry.part === "seat",
    )?.support;
  const seatBone: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["seat"] =
    context.body.surfaces.sockets.seat;
  const poseBody: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const hips: IAutoMovieResolvedBone = poseBody(context.entry.pose)[
    AutoMovieEngineBoneIndex[seatBone.bone]
  ]!;
  const socket: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      seatBone,
    )(hips).point;
  const seatGap: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
      socket,
      seated.point(context.body, chairSeat),
    ),
  );
  const yawGap: number = context.entry.posture.yaw - chairSeat.yaw;
  if (
    (support?.kind === "prop" && support.subject !== on) ||
    support?.kind === "person" ||
    seatGap > HUMAN_HANDRIM_STROKE_FORM_CONTACT_GAP ||
    Math.abs(yawGap - 360 * Math.round(yawGap / 360)) >
      HUMAN_HANDRIM_STROKE_FORM_SEAT_HEADING_GAP
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "seat",
      value: support?.kind === "prop" ? support.subject : seatGap,
      feasible: { kind: "alternatives", values: [on] },
      reason: "the entry seat is not aligned on the named chair",
      fix: "sit on the named chair before beginning the stroke",
    });

  function frameAt(t: number): IAutoMovieRigidTransform {
    return chair.frame(context.offset + t);
  }
  const {
    posture: catchPosture,
    frame: catchFrame,
  }: IWorkingSeatRidePlanWritten = postureWithFrame(approach);
  const seatCentre: number = chair.prop.affordances!.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.kind === "seat",
  )!.frame.translation.x;
  const releaseFrame: IAutoMovieRigidTransform = frameAt(release);
  const probe: number = Math.min(
    HUMAN_HANDRIM_STROKE_FORM_RIM_RATE_INTERVAL,
    push,
  );
  const catchProbe: number = Math.min(release, approach + probe);
  const releaseProbe: number = Math.max(approach, release - probe);
  const catchProbeFrame: IAutoMovieRigidTransform = frameAt(catchProbe);
  const releaseProbeFrame: IAutoMovieRigidTransform = frameAt(releaseProbe);
  // A grip carried from a placement of the chair into another.
  const carryCatch: ReturnType<typeof prepareHumanHandrimStrokeDataCarry> =
    prepareHumanHandrimStrokeDataCarry(catchFrame);
  const carryRelease: ReturnType<typeof prepareHumanHandrimStrokeDataCarry> =
    prepareHumanHandrimStrokeDataCarry(releaseFrame);
  const carryProbeToCatch: ReturnType<
    typeof prepareHumanHandrimStrokeDataCarry
  > = prepareHumanHandrimStrokeDataCarry(catchProbeFrame);
  const carryProbeToRelease: ReturnType<
    typeof prepareHumanHandrimStrokeDataCarry
  > = prepareHumanHandrimStrokeDataCarry(releaseProbeFrame);
  const hands: IHand[] = wheels.map(({ side, rim, geometry, radius }: IRim): IHand => {
    const sideOffset: number =
      (side === "left" ? 1 : -1) * (geometry.frame.translation.x - seatCentre);
    if (sideOffset <= 0) return HumanHandrimStrokeRefuseRim(on, rim, side);
    const rimAt: ReturnType<NonNullable<typeof chair.prop.point>> | undefined =
      chair.prop.point?.(rim);

    /*
     * Read the point supplied by the rotating part and its tangent in world
     * metres.
     */
    function gripAt(
      t: number,
      frame: IAutoMovieRigidTransform,
    ): IHumanHandrimStrokeDataGrip {
      const hit: ReturnType<
        ReturnType<NonNullable<typeof chair.prop.point>>
      > = rimAt?.(context.offset + t, chair.state?.(context.offset + t) ?? {});
      if (hit === undefined) return HumanHandrimStrokeRefuseRim(on, rim, side);
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          geometry.frame.translation,
        ),
      );
      const axle: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          frame.rotation,
          geometry.frame.rotation,
        ),
        { x: 0, y: 1, z: 0 },
      );
      const spoke: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        hit.point,
        centre,
      );
      const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        spoke,
        1 / radius,
      );
      const tolerance: number = radius * Math.sqrt(Number.EPSILON);
      if (
        Math.abs(AutoMovieEngineVector3.length(spoke) - radius) > tolerance ||
        Math.abs(AutoMovieEngineVector3.dot(axle, spoke)) > tolerance
      )
        return HumanHandrimStrokeRefuseRim(on, rim, side);
      return {
        point: hit.point,
        normal,
        axis: AutoMovieEngineVector3.cross(axle, normal),
        across: -1,
      };
    }
    const caught: IHumanHandrimStrokeDataGrip = gripAt(approach, catchFrame);
    const released: IHumanHandrimStrokeDataGrip = gripAt(release, releaseFrame);
    const rates: IRimRates = {
      catch: handrimMaterialTransferRate(
        caught,
        carryProbeToCatch(gripAt(catchProbe, catchProbeFrame), catchFrame),
        catchProbe - approach,
      ),
      release: handrimMaterialTransferRate(
        released,
        carryProbeToRelease(
          gripAt(releaseProbe, releaseProbeFrame),
          releaseFrame,
        ),
        releaseProbe - release,
      ),
    };
    const closed: IAutoMovieMotionHumanPosture["joints"] =
      prepareHumanMountRiderClosed(
        context.body,
        side,
        chair.prop.shapes ?? [],
      )(catchPosture, caught, catchFrame);
    return {
      side,
      hold: prepareHumanMountRiderHold(context.body, side),
      gripAt,
      caught,
      released,
      advance: {
        catch: prepareHandrimMaterialTransferAdvance(
          radius,
          rates.catch,
          Math.min(approach, push),
        ),
        release: prepareHandrimMaterialTransferAdvance(
          radius,
          rates.release,
          Math.min(recovery, push),
        ),
      },
      closed,
    };
  });

  const windows: IAutoMovieMotionHumanContactWindow[] = active.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
      part: `${side}Hand`,
      kind: "grip",
      start: approach / end,
      end: release / end,
      support: { kind: "prop", subject: on },
    }),
  );
  /*
   * Compose the carried seated posture and the selected wrist targets.
   */
  const approaching: (t: number) => number = prepareMotionIntervalProgress(
    0,
    approach,
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function posture(t: number): IAutoMovieMotionHumanPosture {
    const clamped: number = Math.max(0, Math.min(end, t));
    if (clamped === 0 || clamped === end) return base.posture(clamped);
    const { posture: riding, frame: chairFrame }: IWorkingSeatRidePlanWritten =
      postureWithFrame(clamped);
    const recovering: number = Math.max(0, (clamped - release) / recovery);
    const weight: number =
      clamped < approach ? approaching(clamped) : 1 - share(recovering);
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
      ...riding.limbs,
    };
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...riding.joints,
    };
    for (const hand of hands) {
      const grip: IHumanHandrimStrokeDataGrip =
        clamped < approach
          ? hand.advance.catch(
              carryCatch(hand.caught, chairFrame),
              clamped - approach,
            )
          : clamped < release
            ? hand.gripAt(clamped, chairFrame)
            : hand.advance.release(
                carryRelease(hand.released, chairFrame),
                clamped - release,
              );
      if (recovering > 0) {
        // Disengage outboard before returning to the rest arm pose.
        const outward: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(chairFrame.rotation, {
            x: hand.side === "left" ? 1 : -1,
            y: 0,
            z: 0,
          });
        grip.point = AutoMovieEngineVector3.add(
          grip.point,
          AutoMovieEngineVector3.scale(
            outward,
            context.body.measure.hand * Math.sin(Math.PI * recovering) ** 2,
          ),
        );
      }
      const held: ReturnType<ReturnType<typeof prepareHumanMountRiderHold>> =
        hand.hold(riding, grip, weight, hand.closed);
      const arm: IAutoMovieHumanLimbGoal = {
        ...held.arm,
        planted: clamped >= approach && clamped < release,
      };
      if (hand.side === "left") limbs.leftArm = arm;
      else limbs.rightArm = arm;
      Object.assign(joints, held.fingers);
    }
    return { ...riding, limbs, joints };
  }

  // The existing fit can clamp a goal. Verify the resulting wrists before
  // publishing grip ownership at any point in this staged push.
  for (
    let sample: number = 0;
    sample <= HUMAN_HANDRIM_STROKE_FORM_PUSH_INTERVALS;
    ++sample
  ) {
    const t: number =
      sample === HUMAN_HANDRIM_STROKE_FORM_PUSH_INTERVALS
        ? release
        : approach + (push * sample) / HUMAN_HANDRIM_STROKE_FORM_PUSH_INTERVALS;
    const posed: IAutoMovieMotionHumanPosture = posture(t);
    const bones: IAutoMovieResolvedBones = poseBody(resolve(posed).pose);
    for (const side of active) {
      const wrist: IAutoMovieVector3 =
        bones[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftHand
            : AutoMovieEngineBoneIndex.rightHand
        ]!.worldPosition;
      const goal: IAutoMovieVector3 = (
        side === "left" ? posed.limbs.leftArm : posed.limbs.rightArm
      )!.point;
      const gap: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(wrist, goal),
      );
      if (gap > HUMAN_HANDRIM_STROKE_FORM_CONTACT_GAP)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: `rims.${side}`,
          value: gap,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: HUMAN_HANDRIM_STROKE_FORM_CONTACT_GAP,
            unit: "m",
          },
          reason: `the ${side} wrist misses the rim grip at ${t.toFixed(3)} s`,
          fix: "choose a reachable contact arc or a chair that fits the performer",
        });
    }
  }
  return {
    ...base,
    hands: active,
    contact: "catch",
    events: phases.events,
    contacts: [...base.contacts, ...windows],
    posture,
  };
}

/*
 * The phase endpoints and live reader for one of the riding hands.
 */
interface IHand {
  /*
   * The hand controlled by this rim.
   */
  side: AutoMovieHumanSide;
  /*
   * Read the rim's material point at an action second.
   */
  gripAt: (
    t: number,
    frame: IAutoMovieRigidTransform,
  ) => IHumanHandrimStrokeDataGrip;
  /*
   * The catch grip in the chair's catch placement, solved with the plan.
   */
  caught: IHumanHandrimStrokeDataGrip;
  /*
   * The release grip in the chair's release placement, solved with the plan.
   */
  released: IHumanHandrimStrokeDataGrip;
  /*
   * The continuations of the rim's material motion past the window's
   * boundaries, by the signed time from each.
   */
  advance: {
    catch: ReturnType<typeof prepareHandrimMaterialTransferAdvance>;
    release: ReturnType<typeof prepareHandrimMaterialTransferAdvance>;
  };
  /*
   * Finger joint angles fitted to the chair's coarse collider.
   */
  closed: IAutoMovieMotionHumanPosture["joints"];
  /*
   * The hand's hold on a grip.
   */
  hold: ReturnType<typeof prepareHumanMountRiderHold>;
}

/*
 * A rim's material rotation rates at the grip window's ends, radians per
 * second.
 */
interface IRimRates {
  /*
   * The rate at the catch.
   */
  catch: number;
  /*
   * The rate at the release.
   */
  release: number;
}

/*
 * One hand's declared wheel geometry before building its contact reader.
 */
interface IRim {
  /*
   * The side of the named wheel.
   */
  side: AutoMovieHumanSide;
  /*
   * The wheel's affordance id.
   */
  rim: string;
  /*
   * Its declared axle frame.
   */
  geometry: IAutoMovieAffordance;
  radius: number;
}
