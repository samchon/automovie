import { measureHumanSeatedReachNeed } from "../../internal/seated-reach/measureHumanSeatedReachNeed";
import { prepareHumanSeatedReachPose } from "../../internal/seated-reach/prepareHumanSeatedReachPose";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanHandoverAction,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrehension,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeatedReach,
  IAutoMovieMotionMeeting,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { prepareHumanGripAperture } from "../../compose/internal/prepareHumanGripAperture";
import { prepareHumanGripFingers } from "../../compose/internal/prepareHumanGripFingers";
import { trajectoryArmAtPace } from "../../compose/internal/trajectoryArmAtPace";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { prepareBlendHumanJointBetween } from "../../posture/internal/prepareBlendHumanJointBetween";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { prepareHumanLimbReference } from "../../posture/internal/prepareHumanLimbReference";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

import { HumanHandover } from "./HumanHandover";
import { HumanHandoverMeeting } from "./HumanHandoverMeeting";
import { HumanHandoverUpright } from "./HumanHandoverUpright";
import { HumanPrehension } from "./HumanPrehension";
import { HumanPreshape } from "./HumanPreshape";
import { handshake } from "./handshake";

/*
 * Handing a held prop to a receiver: the giver's half of a handover.
 *
 * The goal is the prop's place, not the arm: the giver carries the held prop so
 * its receiving grip lands on the handover point of the shared plan
 * (`HumanHandover`), holds it there while the receiver's hand arrives and
 * closes, holds on through the transfer time, and only then opens the fingers
 * off the prop, as far as the reach to its grasp opened them and no flatter,
 * and returns the hand to where it hangs; inverse kinematics solves the arm,
 * whose reference (`HumanPosture.IGoal.reference`) passes from the
 * configuration it carried the prop in to the offer's own solution with the
 * transport's progress and back on the way home; on the way out the prop is
 * turned about the vertical where the arm keeps it upright so, back to the
 * offer's own turn at the handover point (`HumanHandoverUpright.prepared`); and the
 * rest of the body holds the posture it was entered in, a seated giver whose
 * arm alone falls short of the offer leaning its trunk forward over the seat
 * with the arm's trajectory (`HumanSeatedReach`, the place read from the partners'
 * one meeting, `HumanHandoverMeeting`). The prop rides the giver's hand until
 * the receiver's grip closes, then the receiver's (the latest grip carries a
 * prop), so it never jumps.
 *
 * Outcomes: `transfer` (the default) as above; `withdraw`, the offer pulled
 * back to where the hand started as the receiver's hand arrives, keeping the
 * prop; `decline`, the offer held through the transfer time and pulled back
 * when the receiver does not reach.
 *
 * Events: `offered` when the prop reaches the handover point, `offerEnd` when
 * the giver's hold there ends, and in a transfer only `release` at the same
 * instant, as the giver lets go. The giver grips the prop until `release` in a
 * transfer. A withdrawn or declined offer never lets go: the grip lasts to the
 * end and the prop stays held into the giver's next action, as a hold the law
 * leaves. The finger opening (0.2 s) is the put down's provisional value.
 */
export namespace handOver {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "handOver";

  /*
   * Cancel table: once the offer's hold ends, the hand is free in a transfer
   * and carries the kept prop otherwise. `offerEnd` is published by every
   * outcome, while `release` is published by a transfer alone.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [
      {
        window: { start: "offerEnd", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    walk: [
      {
        window: { start: "offerEnd", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
  };
  /*
   * Time the fingers take to open at the release, seconds; provisional.
   */
  export const OPEN: number = 0.2;

  /*
   * Plan the giver's half.
   * Parameter context: The action's context.
   * Returns: The plan.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandoverAction.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const body: IAutoMovieMotionHumanBody = context.body;
    const held: IAutoMovieMotionHumanPosture = context.entry.posture;
    const receiver: IAutoMovieMotionHumanPerformerReader = context.performer(
      context.params.to,
    );
    const receiverSide: AutoMovieHumanSide =
      context.params.receiverHand ?? "right";
    const prop: IAutoMovieMotionHumanProp = context.prop(
      context.params.prop,
    ).prop;
    const frame: IAutoMovieRigidTransform = context
      .prop(context.params.prop)
      .frame(context.offset);
    // The place both partners read from one meeting record.
    const met: IAutoMovieMotionMeeting = context.meeting(
      HumanHandoverMeeting.kind({
        giver: side,
        receiver: receiverSide,
        prop,
        frame,
        handle: context.params.handle,
        exchange: HumanHandover.EXCHANGE,
      }),
      HumanHandoverMeeting.GIVER,
      { role: HumanHandoverMeeting.RECEIVER, subject: context.params.to },
    );
    const shared: IAutoMovieMotionHumanHandover.IPlan = HumanHandover.plan({
      giver: {
        body,
        side,
        bones: context
          .performer(context.subject)
          .prepareBones([`${side}Hand`])(context.offset),
      },
      receiver: {
        body: receiver.body,
        side: receiverSide,
        bones: receiver.prepareBones([
          "hips",
          "leftFoot",
          "rightFoot",
          `${receiverSide}Hand`,
        ])(context.offset),
      },
      prop,
      frame,
      handle: context.params.handle,
      ...(context.params.mass === undefined
        ? {}
        : { mass: context.params.mass }),
      ...(context.params.outcome === undefined
        ? {}
        : { outcome: context.params.outcome }),
      meet: prepareHumanFramePoint(met.frame)(met.contacts.meet!),
    });

    // Seated, the trunk leans forward over the seat as far as the offer
    // needs, the hand's target first (`HumanSeatedReach.need`), with the
    // arm's own trajectory in and out; standing, it leans none.
    const entered: IAutoMovieResolvedBones = preparePoseBones(body)(
      context.entry.pose,
    );
    const shoulder: IAutoMovieVector3 =
      entered[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
    const lean: IPlanLean = measureHumanSeatedReachNeed(
      {
        name: HumanHandoverMeeting.GIVER,
        subject: context.subject,
        body,
        posture: held,
        bones: entered,
        seated: context.entry.supports.some(
          (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
            s.kind === "seat",
        ),
      },
      shoulder,
      shared.giverAt.point,
      handshake.prepareArm(body, side)(shoulder).limit,
    );
    const posed: ReturnType<typeof prepareHumanSeatedReachPose> =
      prepareHumanSeatedReachPose(body, lean.joints);
    function leaned(ratio: number): IAutoMovieMotionHumanPosture {
      return posed(held, lean.share * ratio);
    }

    // The giver's path: out to the offer, a hold, then home or back.
    const out: IAutoMovieMotionHumanPrehension.ITransport =
      HumanPrehension.prepareTransport(
        shared.giverFrom.point,
        shared.giverAt.point,
        { x: 0, y: 0, z: 0 },
        0,
        { from: shared.giverFrom.rotation, to: shared.giverAt.rotation },
        shared.offer,
      );
    const pullback: number =
      shared.outcome === "withdraw"
        ? Math.max(shared.offer, shared.gripClosed - 0.5 * shared.reach)
        : shared.release;
    const back: number = shared.offer;
    const home: IAutoMovieMotionHumanPrehension.ITransport =
      HumanPrehension.prepareTransport(
        shared.giverAt.point,
        shared.giverFrom.point,
        { x: 0, y: 0, z: 0 },
        0,
        { from: shared.giverAt.rotation, to: shared.giverFrom.rotation },
        back,
      );
    const opens: boolean = shared.outcome === "transfer";
    const duration: number = pullback + (opens ? OPEN : 0) + back;
    const closed: IAutoMovieMotionHumanPosture["joints"] =
      prepareHumanGripFingers(side)(context.entry.pose);
    // The release opens the fingers off the prop only as far as the hand's
    // withdrawal needs, not out flat toward the receiver who now holds it:
    // back to the pre-shape a reach to this grasp opens to, whose thumb-index
    // aperture is the peak aperture for the width the closed grasp spans
    // (`HumanPreshape.prepareOpen`, Jeannerod's aperture). GraspIt opens a grasping
    // hand only until it is free of contact (graspit 83a6d4c
    // `src/robot.cpp` `Hand::quickOpen`), and MoveIt detaches a held body
    // with its gripper's own release posture before the retreat (moveit2
    // 5399d29 `AttachedBody` `detach_posture`).
    const released: IAutoMovieMotionHumanPosture["joints"] = opens
      ? HumanPreshape.prepareOpen(body, side)(
          closed,
          prepareHumanGripAperture(body, side)(closed),
        ).joints
      : closed;
    const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
      side,
      "relaxed",
    );
    const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
    const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
      body,
      side,
    )(held);

    // The arm's two named instants: the carry it enters in and the offer,
    // solved once on its own. The offer at a small giver's shoulder height
    // needs another elbow than the carry, so a reference of the carry alone
    // left the wrist to make up the forearm's pitch and tilted the prop.
    const referenceOf: ReturnType<typeof prepareHumanLimbReference> =
      prepareHumanLimbReference(limb);
    const carried: IAutoMovieHumanLimbReference = referenceOf(
      context.entry.pose,
    );
    const giverGoal: IAutoMovieHumanLimbGoal = {
      point: shared.giverAt.point,
      rotation: shared.giverAt.rotation,
      bend,
    };
    const offered: IAutoMovieHumanLimbReference = referenceOf(
      prepareResolveHumanPosture(body)({
        ...leaned(1),
        limbs:
          side === "left"
            ? { ...held.limbs, leftArm: giverGoal }
            : { ...held.limbs, rightArm: giverGoal },
      }).pose,
    );
    // Blended as rotations: the two solutions may be written in different
    // charts of the shoulder.
    const upper: ReturnType<ReturnType<typeof prepareBlendHumanJointBetween>> =
      prepareBlendHumanJointBetween(body, `${side}UpperArm`)(
        carried.upper,
        offered.upper,
      );
    const lower: ReturnType<ReturnType<typeof prepareBlendHumanJointBetween>> =
      prepareBlendHumanJointBetween(body, `${side}LowerArm`)(
        carried.lower,
        offered.lower,
      );
    function between(ratio: number): IAutoMovieHumanLimbReference {
      return {
        upper: upper(ratio),
        lower: lower(ratio),
      };
    }
    const openAt: ReturnType<typeof HumanPrehension.prepareShape> | undefined =
      opens
        ? HumanPrehension.prepareShape(
            { entry: closed, open: released, closed: released },
            1,
          )
        : undefined;
    const returnShape:
      | ReturnType<typeof HumanPrehension.prepareShape>
      | undefined = opens
        ? HumanPrehension.prepareShape(
            { entry: released, open: relaxed, closed: relaxed },
            1,
          )
        : undefined;

    // The body at a second with the held hand turned by a yaw, degrees,
    // about the world's up. The offer's rotation is shared with the
    // receiver's grip, so the way out keeps it at both ends and chooses the
    // turn between them its arm meets with the prop upright
    // (`HumanHandoverUpright`). The search shares the transport and pose at
    // each time across its wrist rotations.
    const aboutUp: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    // The phases of the way, each holding its start and not its end: the way
    // out `[0, offer)`, the hold `[offer, pullback)`, the opening
    // `[pullback, pullback + OPEN)` when the fingers open, then the way home.
    const phaseEnds: readonly number[] = opens
      ? [shared.offer, pullback, pullback + OPEN]
      : [shared.offer, pullback];
    const phaseAt: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        phaseEnds.length,
        (index: number): number => phaseEnds[index]!,
      );
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function frameAt(t: number): HumanHandoverUpright.IFrame {
      const clamped: number = Math.min(duration, Math.max(0, t));
      const phase: number = phaseAt(clamped);
      let wrist: IAutoMovieVector3;
      let rotation: IAutoMovieQuaternion;
      let digits: IAutoMovieMotionHumanPosture["joints"] = closed;
      let ratio: number = 1;
      if (phase === 0) {
        wrist = out.wrist(clamped);
        rotation = out.turn(clamped);
        ratio = share(clamped / shared.offer);
      } else if (phase === 1) {
        wrist = shared.giverAt.point;
        rotation = shared.giverAt.rotation;
      } else if (opens && phase === 2) {
        wrist = shared.giverAt.point;
        rotation = shared.giverAt.rotation;
        digits = openAt!(share((clamped - pullback) / OPEN));
      } else {
        const sinceHold: number = clamped - pullback - (opens ? OPEN : 0);
        wrist = home.wrist(sinceHold);
        rotation = home.turn(sinceHold);
        ratio = 1 - share(sinceHold / back);
        if (opens) digits = returnShape!(sinceHold / back);
      }
      const base: IAutoMovieMotionHumanPosture = leaned(ratio);
      return {
        posture: { ...base, joints: { ...base.joints, ...digits } },
        goal: {
          point: wrist,
          bend,
          // Each named instant's solution counts in full at its instant.
          // Between them the blend is no arm's solution of the goal
          // there, so it only keeps the arm on its side and gives way to
          // the hand's rotation, which holds the prop upright.
          reference: {
            ...between(ratio),
            weight: (2 * ratio - 1) ** 2,
          },
          ...(phase === 1 ? { planted: true } : {}),
        },
        rotation: (yaw: number): IAutoMovieQuaternion =>
          phase === 0
            ? AutoMovieEngineQuaternion.multiply(aboutUp(yaw), rotation)
            : rotation,
      };
    }
    const turn: (t: number) => number = HumanHandoverUpright.prepared(
      body,
      side,
      frameAt,
      0,
      shared.offer,
      [0, 0],
    );
    const placed: ReturnType<typeof HumanHandoverUpright.preparePosed> =
      HumanHandoverUpright.preparePosed(side);
    const part: IAutoMovieMotionHumanContactWindow["part"] =
      side === "left" ? "leftHand" : "rightHand";
    // Custody, holds and events agree: the giver lets go and signals it only
    // in a transfer, after the receiver's grip has closed. A kept prop stays
    // in the hand past the action, as an attached body stays on its link
    // until a detach actually removes it (MoveIt 2
    // `RobotState::clearAttachedBody`).
    const plan: IAutoMovieMotionHumanActionPlan = {
      end: duration,
      events: [
        { name: "offered", time: shared.offer },
        { name: "offerEnd", time: pullback },
        ...(opens ? [{ name: "release", time: pullback }] : []),
      ],
      contacts: [
        {
          part: "leftFoot",
          kind: "plant",
          start: 0,
          end: 1,
          support: { kind: "ground" },
        },
        {
          part: "rightFoot",
          kind: "plant",
          start: 0,
          end: 1,
          support: { kind: "ground" },
        },
        {
          part,
          kind: "grip",
          start: 0,
          end: opens ? pullback / duration : 1,
          support: { kind: "prop", subject: context.params.prop },
        },
      ],
      ...(opens
        ? {}
        : {
            holds: [
              {
                side,
                prop: context.params.prop,
                start: 0,
                fingers: closed,
              },
            ],
          }),
      contact: "offered",
      posture: (t: number): IAutoMovieMotionHumanPosture =>
        placed(frameAt(t), turn(t)),
    };
    // Keep the fitted offer and the shared custody window. Once the fingers
    // open, lay the empty return on a continuous arm branch clear of the body.
    return opens
      ? trajectoryArmAtPace({ body, entry: context.entry }, plan, side, {
          start: pullback + OPEN,
          ready: duration,
          relax: duration,
          end: duration,
        })
      : plan;
  }
}

/*
 * The record of `IPlanLean`'s site.
 */
type IPlanLean = {
  share: number;
  joints: IAutoMovieMotionHumanSeatedReach.IJoint[];
};
