import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrutchSit,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSeated,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { humanTimingTransport } from "../../partner-contact/humanTimingTransport";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HumanArmWristShell } from "../../arm-shape/HumanArmWristShell";
import { prepareHumanArmSetup } from "../../arm-trajectory/kinematics/prepareHumanArmSetup";
import { prepareHumanLimbReference } from "./prepareHumanLimbReference";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareStrikingTrunkBones } from "../../striking-body/prepareStrikingTrunkBones";
import {
  type ICrutchSitKitKit,
  type ICrutchSitKitOrder,
  crutchSitKitLateral,
  crutchSitKitGathered,
  prepareCrutchSitKitBlend,
  prepareCrutchSitKitLeg,
} from "./crutchSitKit";
import {
  type ICrutchContacts,
  prepareSlidingCrutch,
  prepareCrutchFoldClearance,
  prepareCarriedCrutch,
  prepareCrutchGripSocket,
  graspCrutch,
} from "./crutchSitPath";
import { preparePlace as humanHandPreparePlace } from "../../hand-placement/human-hand/preparePlace";
import { prepareFacing as humanHandPrepareFacing } from "../../hand-placement/human-hand/prepareFacing";
import { prepareArmrest as seatedHandsPrepareArmrest } from "../../body-kinematics/seated-hands/prepareArmrest";
import { entered as humanSupportFrameEntered } from "../../carrier-support/human-support-frame/entered";

/**
 * Sit down onto a chair with two crutches, in the prescribed order (Cornell
 * Health and HealthLinkBC, Using crutches), from standing with the crutches
 * standing on their tips beside the body.
 *
 *   First each hand closes on its crutch's handgrip where it stands
 *   (`taken`, `graspCrutch`) while the injured leg lifts off the floor to
 *   `STANDING`. Then both crutches are gathered into the injured side's hand
 *   (`gathered`): both hands carry their crutches to stand upright side by
 *   side before the body (`crutchSitKit.gathered`), and the sound crutch is
 *   worn on the injured side's hand from then on.
 *
 *   Then the sit law lowers the body while the sound hand reaches back for
 *   the chair, onto its armrest on the sound side as the sit law places a
 *   hand there, or onto the seat beside the hip, as the seat takes the body
 *   (`reached`); a standing hand cannot reach an armrest behind the hips, so
 *   the reach rides the descent as the sit law's own does. The injured
 *   side's hand brings the crutches down to its seated place beside the
 *   thigh, the crutches tilting top back as their tips slide forward on the
 *   floor to where the crutch's length reaches that place, and the injured
 *   leg goes from `STANDING` to `SEATED`. As the shoulder drops, the crutches
 *   can slide across the floor just far enough to keep the holding wrist
 *   clear of the elbow's folded reach limit, with the grip transform kept
 *   throughout.
 *
 * @param context The crutch sit's context.
 * @param kit Its shared reads.
 * @returns The order's plan before the arms are traced.
 * @throws When no seat is named.
 */
export function prepareCrutchSitDown(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrutchSit>,
  kit: ICrutchSitKitKit,
): ICrutchSitKitOrder {
  const { body, entry, injured, sound, crutch, subject }: ICrutchSitKitKit =
    kit;
  const named: IAutoMovieMotionHumanSeated.ISeat | undefined =
    context.params.seat;
  if (named === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "seat",
      value: null,
      reason: "a crutch sit names the chair it sits on",
      fix: "give the seat",
    });
  // Bound after narrowing: the hoisted `settled` below reads it.
  const seat: IAutoMovieMotionHumanSeated.ISeat = named;
  const f: IAutoMovieVector3 = AutoMovieEngineVector3.fromHeading(seat.yaw);
  const m: (typeof body)["measure"] = body.measure;

  // Each hand takes its crutch's handgrip where the crutch stands.
  function held(side: AutoMovieHumanSide): IAutoMovieMotionHumanHeld.IHeld {
    return graspCrutch(
      side,
      crutch[side],
      kit.start(side),
      entry.yaw,
      subject(side),
      kit.affordances(side),
    );
  }
  const hA: IAutoMovieMotionHumanHeld.IHeld = held(injured);
  const hB: IAutoMovieMotionHumanHeld.IHeld = held(sound);
  const goalA: ReturnType<ReturnType<ICrutchSitKitKit["goal"]>> =
    kit.goal(injured)(hA);
  const goalB: ReturnType<ReturnType<ICrutchSitKitKit["goal"]>> =
    kit.goal(sound)(hB);
  function reachOf(side: AutoMovieHumanSide): number {
    return AutoMovieEngineVector3.distance(
      prepareCrutchGripSocket(body, side)(context.entry.pose),
      (side === injured ? goalA(kit.start(side)) : goalB(kit.start(side)))
        .point,
    );
  }
  const take: number = humanTimingTransport(
    Math.max(reachOf("left"), reachOf("right")),
  );
  const lifted: IAutoMovieHumanLimbReference = prepareHumanLimbReference(
    injured === "left" ? "leftLeg" : "rightLeg",
  )(prepareResolveHumanPosture(body)(entry).pose);

  // The seated hand's grip place beside the injured thigh, and the tip on
  // the floor ahead of it from which the crutch's length reaches it.
  const cA: ICrutchContacts = crutch[injured];
  const seatedAt: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      seat.at,
      AutoMovieEngineVector3.scale(
        crutchSitKitLateral(seat.yaw, injured),
        m.hipHalfWidth + m.thighRadius + BESIDE,
      ),
    ),
    {
      x: -f.x * m.thigh * 0.5,
      y: 2 * m.thighRadius + 0.03,
      z: -f.z * m.thigh * 0.5,
    },
  );
  const tilt: number =
    (Math.acos(Math.min(1, seatedAt.y / cA.length)) * 180) / Math.PI;
  const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    { x: seatedAt.x, y: 0, z: seatedAt.z },
    AutoMovieEngineVector3.scale(
      f,
      cA.length * Math.sin((tilt * Math.PI) / 180),
    ),
  );
  const gatheredA: IAutoMovieRigidTransform = crutchSitKitGathered(
    kit,
    entry,
    injured,
  );
  const gatheredB: IAutoMovieRigidTransform = crutchSitKitGathered(
    kit,
    entry,
    sound,
  );
  const tipA: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    gatheredA.position,
    AutoMovieEngineQuaternion.rotateVector(gatheredA.rotation, cA.tip),
  );
  const gripA: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    gatheredA.position,
    AutoMovieEngineQuaternion.rotateVector(gatheredA.rotation, cA.grip),
  );
  const gather: number = humanTimingTransport(
    Math.max(
      AutoMovieEngineVector3.distance(
        kit.start(injured).position,
        gatheredA.position,
      ),
      AutoMovieEngineVector3.distance(
        kit.start(sound).position,
        gatheredB.position,
      ),
    ),
  );

  // The sound hand's rest on the chair, on the body's posture as it lowers:
  // its armrest as the sit law places a hand there, or the seat beside the hip.
  const armrest: IAutoMovieVector3 | undefined =
    sound === "left" ? seat.armrests?.left : seat.armrests?.right;
  const resting: IAutoMovieMotionHumanHand.IWrist | undefined =
    armrest !== undefined
      ? undefined
      : humanHandPreparePlace(
          body,
          sound,
          "palm",
          "flat",
        )(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.add(
              seat.at,
              AutoMovieEngineVector3.scale(
                crutchSitKitLateral(seat.yaw, sound),
                m.hipHalfWidth + m.thighRadius + BESIDE,
              ),
            ),
            { x: -f.x * m.thigh * 0.6, y: 0, z: -f.z * m.thigh * 0.6 },
          ),
          humanHandPrepareFacing(sound, {
            fingers: "forward",
            palm: "down",
          })(seat.yaw),
        );
  const armrestAt: ReturnType<typeof seatedHandsPrepareArmrest> | undefined =
    armrest === undefined
      ? undefined
      : seatedHandsPrepareArmrest(body, sound, armrest, seat.yaw);
  const soundHang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, sound, 0.2);
  function settled(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieHumanLimbGoal {
    return armrestAt !== undefined
      ? armrestAt(posture)
      : {
          ...resting!,
          bend: soundHang(posture),
        };
  }
  // The outer action replaces both seating-arm paths. Its underlying support
  // keeps the posture and contact windows prepared for this placement stage.
  const { settled: _settled, ...unsettled } = context;
  const seating: IAutoMovieMotionHumanBase.IPreparedSeating =
    AutoMovieMotionHumanBase.prepareSeating(unsettled, { seat });
  const carried: number = take + gather;

  // The sit starts once the crutches are gathered; the sound hand reaches
  // back for the chair as the body lowers, onto it as the seat takes the
  // body, as the sit law brings a hand to its armrest.
  const lower: number = carried;
  const descent: number = seating.times.seated;
  const reach: number = seating.times.contact;
  const duration: number = lower + seating.end;
  const arm: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(
    body,
    injured,
  );
  const minimum: number = HumanArmWristShell(arm);
  const shoulder: AutoMovieHumanoidBone = arm.bones.upper;
  const shoulderAt: ReturnType<typeof prepareStrikingTrunkBones> | undefined =
    minimum > 0 ? prepareStrikingTrunkBones(body, [shoulder]) : undefined;
  const outward: IAutoMovieVector3 = crutchSitKitLateral(seat.yaw, injured);
  const fold: ReturnType<typeof prepareCrutchFoldClearance> =
    prepareCrutchFoldClearance(
      outward,
      minimum,
      AutoMovieEngineFilmTolerance.SELF,
    );
  function hold(
    under: IAutoMovieMotionHumanPosture,
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieHumanLimbGoal {
    const goal: IAutoMovieHumanLimbGoal = goalA(frame);
    const at: IAutoMovieResolvedBone | undefined =
      shoulderAt?.(under)[AutoMovieEngineBoneIndex[shoulder]];
    if (at === undefined) return goal;
    const spread: IAutoMovieRigidTransform = fold(
      frame,
      at.worldPosition,
      goal.point,
    );
    return spread === frame ? goal : goalA(spread);
  }
  const movedA: ReturnType<typeof prepareCarriedCrutch> =
    prepareCarriedCrutch(kit.start(injured), gatheredA);
  const movedB: ReturnType<typeof prepareCarriedCrutch> =
    prepareCarriedCrutch(kit.start(sound), gatheredB);
  const slide: ReturnType<typeof prepareSlidingCrutch> =
    prepareSlidingCrutch(cA, f);
  const slideTip: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(tipA, tip);
  const slideGrip: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(gripA, seatedAt);
  const gathered: IAutoMovieHumanLimbGoal = goalB(gatheredB);
  const blend: ReturnType<typeof prepareCrutchSitKitBlend> =
    prepareCrutchSitKitBlend(gathered);
  const rising: ReturnType<typeof prepareCrutchSitKitLeg> =
    prepareCrutchSitKitLeg(lifted, STANDING);
  const lowering: ReturnType<typeof prepareCrutchSitKitLeg> =
    prepareCrutchSitKitLeg(STANDING, SEATED);

  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function posture(t: number): IAutoMovieMotionHumanPosture {
    const clamped: number = Math.min(duration, Math.max(0, t));
    const under: IAutoMovieMotionHumanPosture =
      clamped < lower ? entry : seating.read(clamped - lower);
    const k: number = share(
      Math.min(1, Math.max(0, (clamped - lower) / descent)),
    );
    const injuredArm: IAutoMovieHumanLimbGoal =
      clamped < carried
        ? goalA(movedA((clamped - take) / gather))
        : hold(under, slide(slideTip(k), slideGrip(k)));
    const soundArm: IAutoMovieHumanLimbGoal =
      clamped < carried
        ? goalB(movedB((clamped - take) / gather))
        : blend(settled(under))((clamped - carried) / reach);
    return kit.write(
      under,
      injured === "left"
        ? { left: injuredArm, right: soundArm }
        : { left: soundArm, right: injuredArm },
      clamped < take
        ? rising(clamped / take)
        : lowering((clamped - lower) / descent),
    );
  }
  function later(ratio: number): number {
    return (lower + ratio * seating.end) / duration;
  }
  function grip(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanContactWindow["part"] {
    return side === "left" ? "leftHand" : "rightHand";
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    {
      part: sound === "left" ? "leftFoot" : "rightFoot",
      kind: "plant",
      start: 0,
      end: lower / duration,
      support: { kind: "ground" },
    },
    ...seating.part.contacts
      .filter(
        (w: IAutoMovieMotionHumanContactWindow): boolean =>
          w.part !== (injured === "left" ? "leftFoot" : "rightFoot") &&
          w.part !== "leftHand" &&
          w.part !== "rightHand",
      )
      .map(
        (
          w: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...w,
          start: later(w.start),
          end: later(w.end),
        }),
      ),
    {
      part: grip(injured),
      kind: "grip",
      start: take / duration,
      end: 1,
      support: { kind: "prop", subject: subject(injured) },
    },
    {
      part: grip(sound),
      kind: "grip",
      start: take / duration,
      end: carried / duration,
      support: { kind: "prop", subject: subject(sound) },
    },
    {
      part: grip(sound),
      kind: "plant",
      start: (lower + reach) / duration,
      end: 1,
      support: humanSupportFrameEntered(context),
    },
  ];
  const events: IAutoMovieMotionEvent[] = [
    { name: "taken", time: take },
    { name: "gathered", time: carried },
    { name: "reached", time: (lower + reach) },
    ...seating.part.events.map(
      (e: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...e,
        time: lower + e.time,
      }),
    ),
  ];
  return {
    duration,
    ready: take,
    posture,
    contacts,
    events,
    holds: [{ side: injured, prop: subject(injured), start: 1 }],
    wears: [
      {
        prop: subject(sound),
        bone: injured === "left" ? "leftHand" : "rightHand",
        start: carried / duration,
      },
    ],
    base: seating.part.ends,
  };
}

/**
 * The injured leg held off the floor standing, degrees: the crutch walk's
 * three-point gait's hip and knee flexion.
 */
const STANDING: IAutoMovieHumanLimbReference = {
  upper: [30, 0, 0],
  lower: [80, 0, 0],
};

/**
 * The injured leg held forward off the floor seated, degrees (provisional: the
 * thigh level, the shank 30 degrees forward of vertical).
 */
const SEATED: IAutoMovieHumanLimbReference = {
  upper: [90, 0, 0],
  lower: [60, 0, 0],
};

/**
 * How far a seated hand rests beside the thigh's side, metres (provisional: a
 * hand's breadth out).
 */
const BESIDE: number = 0.08;
