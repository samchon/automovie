import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrehension,
  IAutoMovieQuaternion,
  IAutoMovieResolveMutualGoal,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanClasp } from "./HumanClasp";
import { humanGraspStanding } from "../../compose/internal/HumanGrasp";
import { humanGripFingers } from "../../compose/internal/humanGripFingers";
import { HumanPrehension } from "./HumanPrehension";
import { handshakeMeeting } from "./handshakeMeeting";
import { handshakeOffer } from "./handshakeOffer";
import { handshakePlayback } from "./handshakePlayback";
import { handshakeStance } from "./handshakeStance";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planStand } from "../../compose/locomotion/stand";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";

/*
 * Shaking hands with a partner: both bring the same hand's palm to one shared
 * point, clasp, pump together and let go.
 *
 * The goal is the meeting, not the arm: each palm socket is brought to the
 * point `handshakeOffer.point` places between the two offering elbows, where
 * both forearms reach it with the upper arms as they offer (the taller of two
 * unequal partners extends the elbow and reaches down, lowering the upper arm
 * toward hanging before the arm straightens, the shorter flexes the elbow and
 * raises the forearm, and neither raises the upper arm), with the palm facing
 * the partner's palm across the line between the two people and the fingers
 * pointing at the partner along the line that halves the angle between the two
 * forearms, so two right hands meet web to web with their thumbs up; the two
 * hands then turn in their palms' planes together, the palms' contact
 * unchanged, to the pair of turns whose open hands keep every phalanx off the
 * other's forearm and which both arms reach best at the clasp and at the pump's
 * top and bottom alike (`HumanClasp.choose`), so each hand's fingers close
 * round the other's hand rather than lie along its wrist. Inverse kinematics
 * solves each arm (`HumanHand.place`, the Final IK and Unreal Control Rig
 * practice of an effector socket on a world target), and through the clasp and
 * the pump the arm keeps the configuration it clasped in
 * (`HumanPosture.IGoal.reference`); the feet stay planted as the stand law
 * places them. Both partners read the point from one meeting record
 * (`handshakeMeeting`), computed once from the two shoulders, so the palms meet
 * without either reading the other's moving hand. A seated pair whose arms
 * alone fall short leans its trunks forward over the seat, the hand's target
 * first (`HumanSeatedReach`, Chan and Dubey 1995), the lean coming in over the
 * reach and going over the return. The comfortable reach is the
 * shoulder-to-palm distance of an arm offering a hand: the upper arm 30 degrees
 * forward of hanging and the elbow flexed 45 degrees, which slopes the forearm
 * 15 degrees down to the hand, both provisional, as no measurement of the
 * offering arm was located. The slope is what lets two hands clasp with both
 * elbows low: each hand's fingers clear the partner's forearm only when they
 * point about 65 degrees off it (measured on the sweep's bodies between two
 * turns of 30 and two of 37.5 degrees), the wrist deviates 30 degrees less the
 * 5.5 the pump takes, and two level forearms leave the rest to a raised elbow;
 * two forearms each sloping 15 degrees down supply it. `gap` is the chest gap
 * at which both such arms meet, the distance partners stand at to shake hands.
 * The limit is the straight arm less the pump's amplitude, so the pump stays
 * within reach above and below the meeting point.
 *
 * Phases, the handshake's reach, grasp, shake and release (Jindai et al.,
 * reviewed by Prasad et al. 2022, Human-Robot Handshaking: A Review, Int. J.
 * Soc. Robot.): the reach is a minimum-jerk transport whose time is the
 * reach-to-grasp movement time over the comfortable reach (`HumanPrehension`),
 * the longer of the two partners' so both palms arrive together; the hand opens
 * during the reach to the offered hand of `HumanClasp.open` and its digits
 * close from there on the partner's hand by the clasp (`HumanGrip`); the shake
 * moves the shared point up and down at 2.43 Hz for two cycles, the greeting
 * handshake of Tagne et al. 2016 (0.90 s of main shaking at 2.43 Hz, as
 * tabulated by Prasad et al.), with a vertical amplitude of 25 mm about the
 * point that is provisional (no study located reports the amplitude; the robot
 * reference of Wang et al. used 10 cm peak to peak) and a `sin^2` envelope so
 * the pump starts and stops at rest; then the fingers open and the hand returns
 * to where it hung over another reach time.
 *
 * Outcomes (`outcome`, stated for both partners): `shake` as above; `offer`,
 * the hand reaches the point open and waits there unpumped through the shake's
 * time before it returns, while the partner `refuse`s: it does not reach, and
 * stands, or holds its seat, over the same clock.
 *
 * Events: `ready` when the hands meet, or would, and `relax` as they start
 * back, from every outcome; a shake adds `clasp` and `gripClosed` at `ready`,
 * as the palms meet and the fingers close, and `shakeEnd` and `release` at
 * `relax`, as the pump ends and the hand opens. Only a shake grips the
 * partner's palm region, from `clasp` to `release`, so a declined handshake
 * signals no clasp. A handshake cut into a stand before `ready` is a withdrawn
 * reach: the hand returns under the transition's inertialization, continuous
 * in velocity, with no offset left once the blend ends.
 *
 * Both partners must stand, or sit leaning, within reach when the handshake
 * starts; the mutual goal refuses a gap neither arm can close. The partner's
 * shoulder is read at the start, so the partner's earlier actions must be
 * placed first, which `AutoMovieMotionHumanChain.pair` arranges.
 *
 * Pace and skill. The clasp, the pump and the release are shared instants of
 * both partners' hands on one palm, so neither partner's pace or skill may
 * retime them alone: a faster or a more practiced hand would leave the
 * other's grip. The meeting's timing is the pair's, and a skill difference
 * between the two partners changes neither.
 */
export namespace handshake {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "handshake";

  /*
   * Cancel table: withdrawn before the hands meet, or ended once they start
   * back. Every outcome publishes `ready` and `relax`, a shake's `clasp` and
   * `release` at the same instants.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [
      {
        window: { start: 0, end: "ready" },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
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
   * Pump frequency, hertz (Tagne et al. 2016, greeting).
   */
  export const FREQUENCY: number = 2.43;

  /*
   * Pump amplitude about the meeting point, metres; provisional.
   */
  export const AMPLITUDE: number = 0.025;

  /*
   * Plan a handshake.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the partners stand beyond reach of each other,
   * or the pump count is not a positive integer.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandshake.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const pumps: number = AutoMovieMotionHumanRefusal.Bound.whole(
      "count",
      context.params.count ?? 2,
    );
    const outcome: IAutoMovieMotionHumanHandshake.Outcome =
      context.params.outcome ?? "shake";
    const body: IAutoMovieMotionHumanBody = context.body;
    const other: IAutoMovieMotionHumanPerformerReader = context.performer(
      context.params.partner,
    );
    const partner: IAutoMovieMotionHumanBody = other.body;

    // The meeting point from both acting shoulders at the start, read from
    // the one record both partners share (`handshakeMeeting`).
    const observed: readonly AutoMovieHumanoidBone[] = [
      "hips",
      "leftFoot",
      "rightFoot",
      `${side}UpperArm`,
      `${side}Hand`,
    ];
    const entered: IAutoMovieResolvedBones = poseBones(
      body,
      context.entry.pose,
      observed,
    );
    const mine: IAutoMovieVector3 =
      entered[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
    const otherBones: ReturnType<
      IAutoMovieMotionHumanPerformerReader["bones"]
    > = other.bones(context.start, observed);
    const theirs: IAutoMovieVector3 =
      otherBones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
    const shake: number = pumps / FREQUENCY;
    const { meeting, lean }: handshakeMeeting.IRead = handshakeMeeting.read(
      context,
      side,
      { pump: AMPLITUDE, shake },
      (
        b: IAutoMovieMotionHumanBody,
        shoulder: IAutoMovieVector3,
      ): IAutoMovieResolveMutualGoal.ISide => arm(b, side, shoulder),
    );
    const meet: IAutoMovieVector3 = meeting.point;

    // Shared timing: the slower partner's reach, then the pump, then the return.
    const reach: number = Math.max(
      HumanPrehension.nominal(arm(body, side, mine).reach, 0),
      HumanPrehension.nominal(arm(partner, side, theirs).reach, 0),
    );
    const back: number = reach;
    const duration: number = reach + shake + back;
    // Standing, the body stands under the handshake, its sway signed in the
    // shaking hand's frame, so a left handshake mirrors a right one
    // (`stand.plan`); seated, it holds the seat it was entered on.
    const seated: boolean = context.entry.supports.some(
      (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        s.kind === "seat",
    );
    const standing: IAutoMovieMotionHumanActionPlan = seated
      ? humanBaseUnder(context, duration)
      : planStand({ ...context, params: { hold: duration } }, side);
    // The pair's one clock, published by every outcome: the hands meet, or
    // would, at `ready`, and start back at `relax`.
    const clock: IAutoMovieMotionHumanActionPlan["events"] = [
      { name: "ready", share: reach / duration },
      { name: "relax", share: (reach + shake) / duration },
    ];
    // A refusing partner does not reach: it stands, or holds its seat, over
    // the pair's clock, its trunk unleaned, and signals no clasp.
    if (outcome === "refuse")
      return {
        ...standing,
        duration,
        events: [...standing.events, ...clock],
      };
    const base: IAutoMovieMotionHumanActionPlan = handshakeMeeting.leaned(
      body,
      standing,
      lean,
      { reach, shake, back },
    );

    // The hand's grasp frame: palm toward the partner's palm, fingers at the
    // partner along the line that halves the two forearms' angle, then both
    // hands turned in their palms' planes together (`HumanClasp.choose`),
    // from both standing postures, so both partners agree on the clasp.
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: theirs.x - mine.x,
      y: 0,
      z: theirs.z - mine.z,
    });
    const left: IAutoMovieVector3 = { x: across.z, y: 0, z: -across.x };
    const palm: IAutoMovieVector3 =
      side === "right" ? left : AutoMovieEngineVector3.scale(left, -1);
    const hands: [HumanClasp.IHand, HumanClasp.IHand] = [
      {
        subject: context.subject,
        body,
        posture: humanGraspStanding(body, entered),
        palm,
        fingers: meeting.fingers,
      },
      {
        subject: context.params.partner,
        body: partner,
        posture: humanGraspStanding(partner, otherBones),
        palm: AutoMovieEngineVector3.scale(palm, -1),
        fingers: AutoMovieEngineVector3.scale(meeting.fingers, -1),
      },
    ];
    const choice: HumanClasp.IChoice = HumanClasp.choose(
      side,
      meet,
      AMPLITUDE,
      ...hands,
    );
    const own: IAutoMovieMotionHumanGrasp.IReach = choice.mine;
    const clasp: IAutoMovieMotionHumanHand.IWrist = own.wrist;
    const turn: IAutoMovieQuaternion = clasp.rotation;

    // Where the hand starts and where it returns to.
    const entry: IAutoMovieResolvedBone =
      entered[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
    const rest: IAutoMovieResolvedBone = poseBones(
      body,
      resolveHumanPosture(body, base.posture(duration)).pose,
      [`${side}Hand`],
    )[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
    const out: IAutoMovieMotionHumanPrehension.ITransport =
      HumanPrehension.transport(
        entry.worldPosition,
        clasp.point,
        palm,
        0,
        { from: entry.worldRotation, to: turn },
        reach,
      );
    const home: IAutoMovieMotionHumanPrehension.ITransport =
      HumanPrehension.transport(
        clasp.point,
        rest.worldPosition,
        AutoMovieEngineVector3.scale(palm, -1),
        0,
        { from: turn, to: rest.worldRotation },
        back,
      );
    const peak: number = HumanPrehension.peak(context.random("peak"));

    // The fingers close from the offered hand round the partner's hand as it
    // will lie at the clasp, posed as the partner's arm will be. An offer the
    // partner refuses stays open at the meeting point: nothing is there to
    // close on.
    const shakes: boolean = outcome === "shake";
    const offered: IAutoMovieMotionHumanPosture["joints"] = HumanClasp.open(
      body,
      side,
    );
    const fingers: IAutoMovieMotionHumanPosture["joints"] = shakes
      ? HumanClasp.close(side, choice, ...hands)
      : offered;
    const shapes: Parameters<typeof HumanPrehension.shape>[0] = {
      entry: humanGripFingers(context.entry.pose, side),
      open: offered,
      closed: fingers,
    };
    const open: Parameters<typeof HumanPrehension.shape>[0] = {
      entry: fingers,
      open: offered,
      closed: HumanHandShape(side, "relaxed"),
    };
    const shapeAt: ReturnType<typeof HumanPrehension.prepareShape> =
      HumanPrehension.prepareShape(shapes, peak);
    const returnShape: ReturnType<typeof HumanPrehension.prepareShape> =
      HumanPrehension.prepareShape(open, 0.5);
    const release: number = reach + shake;
    const playback: ReturnType<typeof handshakePlayback> = handshakePlayback({
      body,
      side,
      base,
      reach,
      shake,
      back,
      duration,
      release,
      clasp,
      fingers,
      reference: own.reference,
      out,
      home,
      shapeAt,
      returnShape,
      // An offered hand waits at the point, unpumped.
      amplitude: shakes ? AMPLITUDE : 0,
      frequency: FREQUENCY,
    });
    // Custody of the partner's palm, its grip and its signals agree: only a
    // shake clasps, so a refused offer publishes no clasp, no closure and no
    // grip, as a handover's withdrawn offer signals no transfer.
    const gripped: IAutoMovieMotionHumanContactWindow = {
      part: side === "left" ? "leftHand" : "rightHand",
      kind: "grip",
      from: reach / duration,
      to: release / duration,
      support: {
        kind: "person",
        subject: context.params.partner,
        region: side === "left" ? "palmLeft" : "palmRight",
      },
    };
    const goals: IAutoMovieMotionHumanActionPlan = {
      duration,
      events: [
        ...clock,
        ...(shakes
          ? [
              { name: "clasp", share: reach / duration },
              { name: "gripClosed", share: reach / duration },
              { name: "shakeEnd", share: release / duration },
              { name: "release", share: release / duration },
            ]
          : []),
      ],
      contacts: [...base.contacts, ...(shakes ? [gripped] : [])],
      contact: shakes ? "gripClosed" : "ready",
      posture: playback.posture,
    };

    // The hand's goal moves through the reach, the pump and the return, so
    // the arm is planned as one admitted trajectory (`trajectoryArmGoal`) instead of
    // fitted afresh at each second, where two nearly tied arm solutions let
    // one instant take the other branch.
    return trajectoryArmGoal({
      context,
      plan: goals,
      side,
      span: { start: 0, ready: reach, relax: release, end: duration },
    });
  }

  /*
   * A body's chest and shoulder offsets in the stand law's own posture, read on
   * the body itself and not estimated from its measures, so a case or an
   * approach places partners by the geometry the handshake will meet.
   * Parameter body: The body.
   * Parameter side: The acting arm; `right` when absent.
   * Returns: The offsets.
   */
  export function stance(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide = "right",
  ): IAutoMovieMotionHumanHandshake.IStance {
    return handshakeStance(body, side);
  }

  /*
   * The horizontal sternum-to-sternum gap at which two partners facing each
   * other shake hands, the gap an approach stops at.
   *
   * Each offering arm reaches forward `u sin(handshakeOffer.SHOULDER) + l
   * cos(slope)` from its shoulder, the forearm `l` carrying the palm socket as
   * `handshakeOffer.forearm` does and sloping `90 - SHOULDER - ELBOW` degrees
   * below level, further down by `handshakeOffer.shape` under the higher elbow
   * and less under the lower, the higher upper arm lowered as that shape says;
   * the two reaches sum to the shoulders' horizontal distance, across which the
   * shaking shoulders sit each to its own side, and each sternum leads its
   * shoulder as the standing body places them (stance). Partners whose
   * floor points stand this gap plus both sternum offsets apart therefore meet
   * palm to palm where `handshakeOffer.point` places the point, both upper arms
   * in the offering shape.
   * Parameter a: One partner.
   * Parameter b: The other.
   * Parameter side: The shaking hand of both; `right` when absent.
   * Returns: Metres.
   */
  export function gap(
    a: IAutoMovieMotionHumanBody,
    b: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide = "right",
  ): number {
    const sa: IAutoMovieMotionHumanHandshake.IStance = stance(a, side);
    const sb: IAutoMovieMotionHumanHandshake.IStance = stance(b, side);
    const s: number = (handshakeOffer.SHOULDER * Math.PI) / 180;
    function elbow(
      body: IAutoMovieMotionHumanBody,
      stood: IAutoMovieMotionHumanHandshake.IStance,
    ): number {
      return stood.height - body.measure.upperArm * Math.cos(s);
    }
    const drop: number = elbow(a, sa) - elbow(b, sb);
    const [higher, lower]: [
      IAutoMovieMotionHumanBody,
      IAutoMovieMotionHumanBody,
    ] = drop >= 0 ? [a, b] : [b, a];
    const shaped: handshakeOffer.IShape = handshakeOffer.shape(
      higher.measure.upperArm,
      handshakeOffer.forearm(higher, side),
      handshakeOffer.forearm(lower, side),
      Math.abs(drop),
      AMPLITUDE,
    );
    function ahead(
      body: IAutoMovieMotionHumanBody,
      lowered: number,
      down: number,
    ): number {
      return (
        body.measure.upperArm *
          Math.sin(((handshakeOffer.SHOULDER - lowered) * Math.PI) / 180) +
        handshakeOffer.forearm(body, side) *
          Math.cos(
            ((90 - handshakeOffer.SHOULDER - handshakeOffer.ELBOW + down) *
              Math.PI) /
              180,
          )
      );
    }
    const shoulders: number =
      ahead(higher, shaped.lowered, shaped.turn) +
      ahead(lower, 0, -shaped.turn);
    const across: number = sa.across + sb.across;
    return (
      Math.sqrt(Math.max(0, shoulders * shoulders - across * across)) -
      (sa.sternum - sa.shoulder) -
      (sb.sternum - sb.shoulder)
    );
  }

  /*
   * One partner's acting arm for the mutual goal: the shoulder, the comfortable
   * reach to the palm at the handshake's elbow flexion, and the straight arm's
   * reach less the pump's amplitude.
   * Parameter body: The body.
   * Parameter side: The arm.
   * Parameter shoulder: The shoulder joint, world metres.
   * Returns: The side.
   */
  export function arm(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    shoulder: IAutoMovieVector3,
  ): IAutoMovieResolveMutualGoal.ISide {
    const upper: number = body.measure.upperArm;
    const lower: number = handshakeOffer.forearm(body, side);
    const flexion: number = (handshakeOffer.ELBOW * Math.PI) / 180;
    return {
      shoulder,
      reach: Math.sqrt(
        upper * upper + lower * lower + 2 * upper * lower * Math.cos(flexion),
      ),
      limit: upper + lower - AMPLITUDE,
    };
  }
}
