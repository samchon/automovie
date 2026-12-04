import { measureHumanSeatedReachNeed } from "../../internal/seated-reach/measureHumanSeatedReachNeed";
import { prepareHumanSeatedReachPose } from "../../internal/seated-reach/prepareHumanSeatedReachPose";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrehension,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReceive,
  IAutoMovieMotionHumanSeatedReach,
  IAutoMovieMotionMeeting,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { prepareCloseHumanGrip } from "../../compose/internal/prepareCloseHumanGrip";
import { prepareHumanGripFingers } from "../../compose/internal/prepareHumanGripFingers";
import { prepareHumanTimingAimed } from "../../compose/internal/prepareHumanTimingAimed";
import { trajectoryArmAtPace } from "../../compose/internal/trajectoryArmAtPace";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

import { HumanHandover } from "./HumanHandover";
import { HumanHandoverMeeting } from "./HumanHandoverMeeting";
import { HumanHandoverUpright } from "./HumanHandoverUpright";
import { HumanPrehension } from "./HumanPrehension";
import { HumanPreshape } from "./HumanPreshape";
import { handshake } from "./handshake";

/*
 * Taking a prop a giver holds out: the receiver's half of a handover.
 *
 * The goal is the offered grip, not the arm: the receiver's grip socket is
 * brought onto the prop's receiving grip where the shared plan
 * (`HumanHandover`) puts the offer, on a reach-to-grasp transport that ends no
 * earlier than the giver's, the fingers opening to the peak aperture on the way
 * and closing on the prop's colliders until contact (`HumanGrip`). The hand
 * holds still through the transfer time while the giver lets go, and then
 * brings the prop in front of the body: the wrist where the elbow hangs at the
 * side flexed to a right angle (the upper arm's length below the shoulder and
 * the forearm's ahead of it), the common carrying posture, the prop kept
 * upright and turned about the vertical as the arm keeps it so
 * (`HumanHandover.upright`). The rest of the body holds the posture it was
 * entered in, a seated receiver whose arm alone falls short of the grip leaning
 * its trunk forward over the seat with the arm's trajectory (`HumanSeatedReach`,
 * the place read from the partners' one meeting, `HumanHandoverMeeting`).
 *
 * Outcomes: `transfer` as above; `withdraw`, the hand stops short by the
 * approach setback as the offer is pulled back, and returns empty; `decline`,
 * the hand stays where it is.
 *
 * Events, in a transfer only: `gripClosed` when the fingers close on the prop,
 * also the plan's contact, and `taken` at the end. The hand grips the prop from
 * `gripClosed` and holds it afterwards. A withdrawn or declined offer leaves
 * the hand empty, so the receiver publishes neither event and no contact, and
 * no cue can read a handover that never happened: a withdrawn offer's receiver
 * publishes `stopped` when its hand stops short, a declined one nothing.
 */
export namespace receive {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "receive";

  /*
   * Cancel table: only at the end, where a transfer's `taken` lies and an empty
   * hand is back. The share holds for every outcome, while `taken` is published
   * by a transfer alone.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [
      {
        window: { start: 1, end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    walk: [
      {
        window: { start: 1, end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
  };

  /*
   * How far the carrying forearm may be raised above level, degrees, level
   * first (provisional: up to the half right angle, a cup held toward the
   * chest).
   */
  export const PITCHES: readonly number[] = [0, 15, 30, 45];

  /*
   * Plan the receiver's half.
   * Parameter context: The action's context.
   * Returns: The plan.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanReceive.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const body: IAutoMovieMotionHumanBody = context.body;
    const held: IAutoMovieMotionHumanPosture = context.entry.posture;
    const giver: IAutoMovieMotionHumanPerformerReader = context.performer(
      context.params.partner,
    );
    const prop: IAutoMovieMotionHumanPropReader = context.prop(
      context.params.prop,
    );
    const giverSide: AutoMovieHumanSide = context.params.giverHand ?? "right";
    // The place both partners read from one meeting record.
    const met: IAutoMovieMotionMeeting = context.meeting(
      HumanHandoverMeeting.kind({
        giver: giverSide,
        receiver: side,
        prop: prop.prop,
        frame: prop.frame(context.offset),
        handle: context.params.handle,
        exchange: HumanHandover.EXCHANGE,
      }),
      HumanHandoverMeeting.RECEIVER,
      { role: HumanHandoverMeeting.GIVER, subject: context.params.partner },
    );
    const shared: IAutoMovieMotionHumanHandover.IPlan = HumanHandover.plan({
      meet: prepareHumanFramePoint(met.frame)(met.contacts.meet!),
      giver: {
        body: giver.body,
        side: giverSide,
        bones: giver.prepareBones([`${giverSide}Hand`])(context.offset),
      },
      receiver: {
        body,
        side,
        bones: context
          .performer(context.subject)
          .prepareBones([
            "hips",
            "leftFoot",
            "rightFoot",
            `${side}Hand`,
          ])(context.offset),
      },
      prop: prop.prop,
      frame: prop.frame(context.offset),
      handle: context.params.handle,
      ...(context.params.mass === undefined
        ? {}
        : { mass: context.params.mass }),
      ...(context.params.outcome === undefined
        ? {}
        : { outcome: context.params.outcome }),
    });
    const takes: boolean = shared.outcome === "transfer";

    // Seated, the trunk leans forward over the seat as far as the grasp
    // needs, the hand's target first (`HumanSeatedReach.need`), with the
    // arm's own trajectory in and out; standing, or declining, it leans none.
    const entered: IAutoMovieResolvedBones = preparePoseBones(body)(
      context.entry.pose,
    );
    const shoulder: IAutoMovieVector3 =
      entered[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
    const lean: IPlanLean =
      shared.outcome === "decline"
        ? { share: 0, joints: [] }
        : measureHumanSeatedReachNeed(
            {
              name: HumanHandoverMeeting.RECEIVER,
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
            shared.receiverAt.point,
            handshake.prepareArm(body, side)(shoulder).limit,
          );
    const posed: ReturnType<typeof prepareHumanSeatedReachPose> =
      prepareHumanSeatedReachPose(body, lean.joints);
    function leaned(ratio: number): IAutoMovieMotionHumanPosture {
      return posed(held, lean.share * ratio);
    }
    const setback: number = HumanPrehension.aperture(shared.target.width);
    const short: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      shared.receiverAt.point,
      AutoMovieEngineVector3.scale(shared.target.approach, setback),
    );
    const arrive: IAutoMovieVector3 = takes ? shared.receiverAt.point : short;
    const out: IAutoMovieMotionHumanPrehension.ITransport =
      HumanPrehension.prepareTransport(
        shared.receiverFrom.point,
        arrive,
        shared.target.approach,
        takes ? setback : 0,
        { from: shared.receiverFrom.rotation, to: shared.receiverAt.rotation },
        shared.reach,
      );

    // After the transfer: the carrying place in front of the body, or home.
    // The forearm is raised as far of `PITCHES` as the arm needs to hold the
    // prop upright there in the hand that took it, at its best turn about
    // the vertical: the grip a giver's height put the hand in may not stay
    // upright with the forearm level.
    const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
      body,
      side,
    )(held);
    // The turn about world up, the same axis for every wrist turn.
    const aboutUp: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    let carry: IAutoMovieVector3 = shared.receiverFrom.point;
    if (takes) {
      const carryAt: ReturnType<typeof HumanHandover.prepareCarried> =
        HumanHandover.prepareCarried(body, held, side);
      carry = carryAt();
      const arm: `${AutoMovieHumanSide}Arm` = `${side}Arm`;
      const tippedOf: ReturnType<typeof HumanHandover.prepareTipped> =
        HumanHandover.prepareTipped(body, side);
      function tipped(goal: IAutoMovieHumanLimbGoal): number {
        return tippedOf({
          ...held,
          limbs: { ...held.limbs, [arm]: goal },
        });
      }
      let least: number = Infinity;
      for (const pitch of PITCHES) {
        // The tilt cannot be negative. Once this pitch's own cost cannot
        // improve the best result, none of its wrist turns can improve it.
        const penalty: number = 0.1 * pitch;
        if (penalty >= least - 1e-9) continue;
        const place: IAutoMovieVector3 = carryAt(pitch);
        for (const yaw of HumanHandover.YAWS) {
          if (penalty >= least - 1e-9) break;
          const tip: number =
            tipped({
              point: place,
              rotation: AutoMovieEngineQuaternion.multiply(
                aboutUp(yaw),
                shared.receiverShown.rotation,
              ),
              bend,
            }) + penalty;
          if (tip < least - 1e-9) {
            least = tip;
            carry = place;
          }
        }
      }
    }
    const end: IAutoMovieVector3 = takes ? carry : shared.receiverFrom.point;
    // A hand that took the prop carries it; an empty one returns as it reached.
    const travel: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(end, arrive),
    );
    const back: number = takes
      ? HumanPrehension.carry(travel)
      : prepareHumanTimingAimed(0)(travel);

    const home: IAutoMovieMotionHumanPrehension.ITransport =
      HumanPrehension.prepareTransport(
        arrive,
        end,
        { x: 0, y: 0, z: 0 },
        0,
        {
          from: takes
            ? shared.receiverShown.rotation
            : shared.receiverAt.rotation,
          to: takes
            ? shared.receiverShown.rotation
            : shared.receiverFrom.rotation,
        },
        back,
      );
    const leave: number = takes ? shared.release : shared.gripClosed;
    const duration: number =
      shared.outcome === "decline" ? shared.release : leave + back;

    const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
      side,
      "relaxed",
    );
    // Keep the digits outside the fitted grip relaxed through approach, hold,
    // and carry.
    const closed: IAutoMovieMotionHumanPosture["joints"] = takes
      ? {
          ...relaxed,
          ...prepareCloseHumanGrip(body, side, shared.target.grip)(
            shared.receiverShown,
            shared.target.colliders,
          ).joints,
        }
      : relaxed;
    const open: IAutoMovieMotionHumanPosture["joints"] =
      HumanPreshape.prepareOpen(body, side)(closed, shared.target.width).joints;
    const peak: number = HumanPrehension.peak(context.random("peak"));
    const shapes: Parameters<typeof HumanPrehension.prepareShape>[0] = {
      entry: prepareHumanGripFingers(side)(context.entry.pose),
      open,
      closed,
    };
    const shapeAt: ReturnType<typeof HumanPrehension.prepareShape> =
      HumanPrehension.prepareShape(shapes, peak);
    const returnShape:
      | ReturnType<typeof HumanPrehension.prepareShape>
      | undefined = takes
        ? undefined
        : HumanPrehension.prepareShape(
            { entry: open, open: shapes.entry, closed: shapes.entry },
            1,
          );

    // The body at a second with the carried hand turned by a yaw, degrees,
    // about the world's up: a hand that took the prop keeps the rotation it
    // showed at the grip, not the one it was asked there, since the prop sits
    // in the hand as the hand was shown, and its upright carry leaves only
    // the turn about the vertical, which the take-away chooses
    // (`HumanHandoverUpright`). The search shares the transport and pose at
    // each time across its wrist rotations.
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function frameAt(t: number): HumanHandoverUpright.IFrame {
      const read: number = Math.min(duration, Math.max(0, t));
      let wrist: IAutoMovieVector3;
      let rotation: IAutoMovieQuaternion;
      let digits: IAutoMovieMotionHumanPosture["joints"];
      let ratio: number = 0;
      if (shared.outcome === "decline" || read < shared.reachStart) {
        wrist = shared.receiverFrom.point;
        rotation = shared.receiverFrom.rotation;
        digits = shapes.entry;
      } else if (read < shared.gripClosed) {
        wrist = out.wrist(read - shared.reachStart);
        rotation = out.turn(read - shared.reachStart);
        digits = shapeAt((read - shared.reachStart) / shared.reach);
        ratio = share((read - shared.reachStart) / shared.reach);
      } else if (read < leave) {
        wrist = arrive;
        rotation = shared.receiverAt.rotation;
        digits = closed;
        ratio = 1;
      } else {
        ratio = 1 - Math.min(1, share((read - leave) / back));
        wrist = home.wrist(read - leave);
        rotation = takes ? shared.receiverShown.rotation : home.turn(read - leave);
        digits = takes ? closed : returnShape!(share((read - leave) / back));
      }
      const base: IAutoMovieMotionHumanPosture = leaned(ratio);
      return {
        posture: { ...base, joints: { ...base.joints, ...digits } },
        goal: {
          point: wrist,
          bend,
          // The grasp's own arm solution anchors the hold, the reach
          // more and more as it arrives, and the take-away less and
          // less as it leaves: at the carrying place the arm is another
          // arm, and a full reference there is paid for by the hand's
          // rotation, which tips what it carries.
          ...(takes && leave <= read
            ? {
                reference: {
                  ...shared.receiverReference,
                  // The ratio is held at 1 first: at the take-away's end it
                  // rounds a hair past 1, and its complement below 0.
                  weight: ratio,
                },
              }
            : takes && shared.gripClosed <= read
              ? { reference: shared.receiverReference }
              : takes && shared.reachStart <= read
                ? {
                    reference: {
                      ...shared.receiverReference,
                      weight: ratio,
                    },
                  }
                : {}),
          ...(takes && shared.gripClosed <= read && read < leave
            ? { planted: true }
            : {}),
        },
        rotation: (yaw: number): IAutoMovieQuaternion =>
          takes && leave <= read
            ? AutoMovieEngineQuaternion.multiply(aboutUp(yaw), rotation)
            : rotation,
      };
    }
    const turn: (t: number) => number = takes
      ? HumanHandoverUpright.prepared(body, side, frameAt, leave, duration, [
          0,
          undefined,
        ])
      : (): number => 0;

    const placed: ReturnType<typeof HumanHandoverUpright.preparePosed> =
      HumanHandoverUpright.preparePosed(side);
    const part: IAutoMovieMotionHumanContactWindow["part"] =
      side === "left" ? "leftHand" : "rightHand";
    // Custody, holds and events agree: only a hand that closes on the prop
    // signals the grip and the taking. A withdrawn offer's hand still turns
    // back where it stops short, an instant the arm's trajectory keeps a knot at.
    const reached: number = Math.min(1, shared.gripClosed / duration);
    const plan: IAutoMovieMotionHumanActionPlan = {
      end: duration,
      events: takes
        ? [
            { name: "gripClosed", time: reached * duration },
            { name: "taken", time: duration },
          ]
        : shared.outcome === "withdraw"
          ? [{ name: "stopped", time: reached * duration }]
          : [],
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
        ...(takes
          ? [
              {
                part,
                kind: "grip" as const,
                start: shared.gripClosed / duration,
                end: 1,
                support: {
                  kind: "prop" as const,
                  subject: context.params.prop,
                },
              },
            ]
          : []),
      ],
      ...(takes
        ? {
            holds: [
              {
                side,
                prop: context.params.prop,
                start: shared.gripClosed / duration,
                fingers: closed,
              },
            ],
          }
        : {}),
      hands: [side],
      ...(takes ? { contact: "gripClosed" } : {}),
      posture: (t: number): IAutoMovieMotionHumanPosture =>
        placed(frameAt(t), turn(t)),
    };
    // Prepare the arm once from the displayed entry through the shared grip
    // and carry. Independent fits could change elbow branches during the reach
    // and give custody preparation a different hand at the same instant. A
    // withdrawn offer's reach is traced the same way, so its hand leaves and
    // regains the hang around the thigh it hangs against: fitted at each
    // second on the straight transport instead, the fingertips swept 19.7 mm
    // into the thigh leaving and 19.3 mm coming back. A declined offer makes
    // no reach.
    return shared.outcome !== "decline"
      ? trajectoryArmAtPace({ body, entry: context.entry }, plan, side, {
          start: shared.reachStart,
          ready: shared.gripClosed,
          relax: leave,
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
