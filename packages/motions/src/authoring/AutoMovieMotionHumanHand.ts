import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanDigit,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieHumanDigitGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandSites,
  IAutoMovieMotionHumanHandVoiced,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionInfluence,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedDrive,
} from "@automovie/interface";

import { motionHumanHeld } from "../compose/internal/motionHumanHeld";
import { prepareHumanCurve } from "../compose/prepared/prepareHumanCurve";
import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { closeHumanGrip } from "../compose/internal/HumanGrip";
import { heldDigits } from "../handling/internal/heldDigits";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanColliderPlacement } from "../posture/internal/HumanColliderPlacement";
import { HumanDigitFit } from "../posture/internal/HumanDigitFit";
import { HumanFingering } from "../posture/internal/HumanFingering";
import { HumanHand } from "../posture/internal/HumanHand";
import { HumanPinch } from "../posture/internal/HumanPinch";
import { HumanTyping } from "../posture/internal/HumanTyping";
import { typeTextTiming } from "../compose/internal/typeTextTiming";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { fingerSites } from "./internal/fingerSites";
import { humanFrameScope } from "./internal/humanFrameScope";
import type { IHumanLimbBeneath } from "./internal/IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "./internal/IHumanLimbBeneathGoal";
import { humanLimbBeneath } from "./internal/humanLimbBeneath";
import { humanLimbBeneathGoal } from "./internal/humanLimbBeneathGoal";
import { influenceWeightKeys } from "./internal/influenceWeightKeys";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import type { IHumanColliderPlacementPlaced } from "../posture/internal/IHumanColliderPlacementPlaced";
import { HumanHandShape } from "../posture/internal/HumanHandShape";
import { alignHumanHandSurface } from "../posture/internal/alignHumanHandSurface";
import { HumanHandDirection } from "../posture/internal/HumanHandDirection";

type DigitAngles = NonNullable<IAutoMovieMotionHumanPosture["joints"][AutoMovieHumanoidBone]>;

/*
 * The instant an aperture peaks: the digits open from their entry angles to
 * the aperture's from its start, then close on the held angles by `closed`.
 * A clinical angle moves by its displacement times the minimum-jerk share, so
 * its peak speed is that displacement times the profile's midpoint rate over
 * the segment's duration; the registered performance gate caps it at 900°/s,
 * which bounds the peak between the earliest the widest opening allows and
 * the latest the widest closing allows. Within those, the peak is the
 * aperture's share of the way to the closure, and no later than the closure's
 * own lead before `closed`.
 */
function aperturePeak(
  approach: IAutoMovieMotionHumanHand.IAperture,
  initial: IAutoMovieMotionHumanPosture["joints"],
  target: IAutoMovieMotionHumanPosture["joints"],
  closed: number,
  closure: number,
): number {
  let openingTravel: number = 0;
  let closingTravel: number = 0;
  for (const bone of Object.keys(target) as AutoMovieHumanoidBone[]) {
    const held: DigitAngles = target[bone]!;
    const entry: DigitAngles = initial[bone] ?? [0, 0, 0];
    const open: DigitAngles = approach.joints[bone] ?? entry;
    openingTravel = Math.max(openingTravel, digitTravel(entry, open));
    closingTravel = Math.max(closingTravel, digitTravel(open, held));
  }
  const rate: number = AutoMovieEngineMotionSampling.minimumJerkRate(0.5) / 900;
  const earliest: number = approach.from + openingTravel * rate;
  const latest: number = closed - closingTravel * rate;
  if (earliest > latest)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: closed,
      feasible: {
        kind: "range",
        minimum: earliest + closingTravel * rate,
        maximum: null,
        unit: "s",
      },
      reason: "the fingers cannot open and close by the grip instant within 900°/s",
      fix: "allow more time before closing the grip",
    });
  return Math.max(
    earliest,
    Math.min(
      latest,
      closed - closure,
      approach.from + approach.peak * (closed - approach.from),
    ),
  );
}

function digitTravel(from: DigitAngles, to: DigitAngles): number {
  return Math.max(
    Math.abs(to[0] - from[0]),
    Math.abs(to[1] - from[1]),
    Math.abs(to[2] - from[2]),
  );
}

/**
 * The hand's shapes and its digits: a named shape held over a window, the
 * digits closed on a solid (solved, never authored), an opposed pinch, a digit
 * pressing a key, the digits assigned to a sequence, and the hand's rotation
 * from a named facing.
 *
 * Closure curls the grip kind's digits proximal to distal until each phalanx
 * first touches the object (Miller and Allen 2004), the four fingers before the
 * thumb in a power grip (Napier 1956); the phalanges are the body's own digit
 * colliders.
 */
export namespace AutoMovieMotionHumanHand {
  /**
   * Read where one of a hand's surfaces lies on the hand: its point, outward
   * normal and forward, relative to the wrist joint in the hand's rest frame.
   *
   * Use it where a law needs a hand surface's own geometry rather than a place
   * in the world: a palm's normal to lay a slab against, a fingertip's reach
   * past the wrist. For where that surface is at a second of an action, read a
   * `hand` frame target through `AutoMovieMotionHumanFrame.at`.
   *
   * Inputs: the body; `side`, the hand; `surface`, a surface of
   * `IAutoMovieMotionHumanHand.Surface` (`palm`, `wrist`, a digit's tip or
   * pad); `shape`, the hand's shape, `relaxed` when absent, which matters only
   * for a digit's tip or pad; `curl`, degrees of extra finger flexion over the
   * shape, 0 when absent, likewise only for a digit's tip or pad.
   *
   * Result: the surface's frame, its point in metres from the wrist joint and
   * its normal and forward unit vectors, all in the hand's rest frame. No
   * refusal; skill and seed change nothing.
   *
   * Modeled on Unity `Animator.GetBoneTransform` read in the hand's rest frame.
   *
   * @param body The body.
   * @param props The hand, the surface, the shape and the curl.
   * @returns The surface's frame in the hand's rest frame.
   */
  export function surface(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.ISurface,
  ): IAutoMovieMotionHumanHand.IFrame {
    return HumanHand.offset(
      body,
      props.side,
      props.surface,
      props.shape ?? "relaxed",
      props.curl ?? 0,
    );
  }

  /**
   * Read a named hand shape's finger and thumb joint angles.
   *
   * Use them as a law's own key postures for the digits, such as a posture
   * that holds a fist or blends from a flat hand to a point; to hold a shape
   * over a window, compose `shape` instead. Result: clinical degrees by bone,
   * every finger and thumb segment of that hand, a fresh record. No refusal;
   * skill and seed change nothing here.
   *
   * Modeled on Unity `HumanPoseHandler` finger muscle values, as clinical degrees.
   *
   * @param side The hand.
   * @param shape The shape: `relaxed`, `flat`, `point`, `fist` or `bridge`.
   * @returns The digits' joint angles, clinical degrees by bone.
   */
  export function angles(
    side: AutoMovieHumanSide,
    shape: IAutoMovieMotionHumanHand.Shape,
  ): Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>> {
    return HumanHandShape(side, shape);
  }

  /**
   * Blend two sets of joint angles linearly, axis by axis.
   *
   * Use it to key a hand between two shapes or two digit postures, such as a
   * hand half open from a fist to a flat palm; a bone one set leaves out reads
   * as 0° there. The blend is `from + (to - from) * share` on every axis of
   * every bone either set names, with no clamp and no time profile: read it at
   * a key's share and let the key curve carry it between keys. For a joint
   * with several rotation axes moving far, blend its rotation instead. No
   * refusal; skill and seed change nothing here.
   *
   * Modeled on Unity `HumanPose` muscle blending, linear per axis.
   *
   * @param from The first set, clinical degrees by bone.
   * @param to The second set, clinical degrees by bone.
   * @param share The share of the way, 0 at `from` and 1 at `to`.
   * @returns The blend, a fresh record.
   */
  export function blend(
    from: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
    to: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
    share: number,
  ): IAutoMovieMotionHumanPosture["joints"] {
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const bone of new Set<AutoMovieHumanoidBone>([
      ...(Object.keys(from) as AutoMovieHumanoidBone[]),
      ...(Object.keys(to) as AutoMovieHumanoidBone[]),
    ])) {
      const a: readonly [number, number, number] = from[bone] ?? [0, 0, 0];
      const b: readonly [number, number, number] = to[bone] ?? [0, 0, 0];
      out[bone] = [
        a[0] + (b[0] - a[0]) * share,
        a[1] + (b[1] - a[1]) * share,
        a[2] + (b[2] - a[2]) * share,
      ];
    }
    return out;
  }

  /**
   * The hand rotation that lays a surface of the hand on a world frame: the
   * surface's normal turned exactly onto the world normal, and its forward as
   * near the world forward as that leaves it.
   *
   * Use it to orient a hand a law places itself, such as a palm laid flat on a
   * rung with the fingers along it; read the surface's rest frame with
   * `surface`. For a whole hand goal at once, read `wrist`. Each pair is
   * completed to a right-handed orthonormal frame (the normal, the forward's
   * part across it, their cross product), and the rotation is the world frame
   * times the inverse of the rest one.
   *
   * Modeled on Unity `Quaternion.LookRotation` with a normal and a forward.
   *
   * @param rest The surface's normal and forward in the hand's rest frame.
   * @param world The normal and forward asked in the world.
   * @returns The hand's world rotation from rest.
   * @throws {Error} When a forward is parallel to its normal, which leaves the
   *   turn about the normal undefined; give a forward across the normal.
   */
  export function align(
    rest: IAutoMovieMotionHumanHand.IAlignment,
    world: IAutoMovieMotionHumanHand.IAlignment,
  ): IAutoMovieQuaternion {
    return alignHumanHandSurface(rest, world);
  }

  /**
   * The wrist goal that lays a hand surface on a world frame: where the wrist
   * joint goes and how the hand turns so the surface's point lands on the
   * frame's point and its normal and forward on the frame's.
   *
   * Use it to derive a hand goal from a contact a law places itself, such as a
   * palm on a rung or a fingertip on a button, and pass it as the arm's goal.
   * Inputs: `side`, the hand; `surface`, the surface laid; `target`, the
   * world frame, its point in metres and its normal and forward unit vectors;
   * `shape`, the hand's shape, `relaxed` when absent, which matters only for a
   * digit's tip or pad. No refusal; skill and seed change nothing here.
   *
   * Modeled on Unity `Animator.SetIKPosition` and `SetIKRotation` for the hand goal.
   *
   * @param body The body.
   * @param props The hand, the surface, the frame and the shape.
   * @returns The wrist joint, world metres, and the hand's rotation from rest.
   */
  export function wrist(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IWristProps,
  ): IAutoMovieMotionHumanHand.IWrist {
    return HumanHand.reach(
      body,
      props.side,
      props.surface,
      props.target,
      props.shape ?? "relaxed",
    );
  }

  /**
   * Type text on a keyboard prop: each key pressed by its touch-typing finger at
   * its time, the arms carrying the hands over the keys.
   *
   * Use it for text. Use `chord` or `press` for single keys, and `sequence` for
   * thumbs on a phone. Lay the phases with `measureType`, whose times it presses
   * at from `from`, and whose fingering is `fingering`'s `typing`.
   *
   * Result: the typing arms and hands, a contact window and a drive per key, and
   * an event per key. It reports the defaults `press.hold` and `reach.margin`.
   *
   * Skill sets the interval between keys, and the seed scatters it, as
   * `measureType` states. The fingers never change with them.
   *
   * Modeled on Drake `KinematicTrajectoryOptimization::AddPathPositionConstraint`
   * (`planning/trajectory_optimization/kinematic_trajectory_optimization.h` at
   * a09e1934c7efe9350ce61edb978375f6c9386862), keyed per stroke.
   *
   * @param context The occurrence's context.
   * @param props The phases, window, keyboard, text and hands.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `keyboard`) for a
   *   prop without key sites: give it keys. `parameter` (axis `text`) for a
   *   character with no key: type its unshifted key. `reach` (axis `keyboard`)
   *   for a keyboard out of reach: bring it nearer.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function type<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IType<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanHand.type",
      [context, props],
    );
  }

  /**
   * Move one hand's digits through keys: texting thumbs, turned pages, dealt
   * cards, knitting, braids, sign language or a coin worked between the fingers.
   *
   * Use it when the digits' order and contacts are the act. Use `shape` for one
   * held shape, `press` or `chord` for straight key presses, `type` for text,
   * `voice` for an instrument and `close` for a grip. The arm stays the caller's
   * `AutoMovieMotionHumanReach.arm`.
   *
   * At each key a digit lies on its contact or takes its angles, and the digits a
   * key omits keep their last. A contact holds until the next key unless `hold`
   * is false. Between keys each joint follows one curve, at rest only at a key
   * with `stop`.
   *
   * Result: the hand's digit channels over the keys, a contact window per held
   * contact, and each key's `event`. It reports the default `contact.touch`.
   *
   * Skill and seed change nothing: the keys are exact.
   *
   * Modeled on Drake `KinematicTrajectoryOptimization::AddPathPositionConstraint`
   * (`planning/trajectory_optimization/kinematic_trajectory_optimization.h` at
   * a09e1934c7efe9350ce61edb978375f6c9386862).
   *
   * @param context The occurrence's context.
   * @param props The hand, its keys, and what it holds meanwhile.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `keys`) for keys out
   *   of order or a digit stated twice: order them and state it once. `reach`
   *   (axis `keys[i].digits[j]`) for a contact the digit cannot reach, or one
   *   that puts it through another digit: move the target or name another digit.
   *   `affordance` (axis `prop`) when the hand does not hold `prop`: take it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function sequence<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.ISequence<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanHand.sequence",
      [context, props],
    );
  }

  /**
   * Work a button through its opening, or draw a zip by its pull, with a pinch.
   *
   * Use it for both the closing and the opening of a garment's fastener. Use
   * `AutoMovieMotionHumanGrip.drive` for a handle, and `sequence` for knots and
   * laces.
   *
   * The thumb and index pinch opposed faces at `at`. A button is turned on its
   * edge, passed through the opening and laid flat by `until`. A zip's slider
   * moves along its articulation. With `steady` the other hand holds the cloth.
   *
   * Result: the arms and hands, the pinch's contact windows from `at`, the
   * fastener's drive, and the events `pinched` at `at` and `fastened` at `until`.
   * It reports the defaults `contact.touch` and `reach.margin`.
   *
   * Skill and seed change nothing here.
   *
   * Modeled on MoveIt `CartesianInterpolator::computeCartesianPath`
   * (`moveit_core/robot_state/include/moveit/robot_state/cartesian_interpolator.hpp`
   * at 5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b).
   *
   * @param context The occurrence's context.
   * @param props The hand, the fastener, its direction and the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `fastener.button`)
   *   for a button whose face turns away from the hand: use the other hand.
   *   `affordance` (axis `fastener.opening`) for one narrower than the button:
   *   widen it. `affordance` (axis `fastener.pull`) for faces that are not
   *   opposed: name two that are. `reach` (axis `fastener`) for a fastener
   *   beyond the hand: bring it nearer. `parameter` (axis `at`) for instants out
   *   of order: order `from`, `at`, `until`, `to`.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function fasten<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IFasten<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanHand.fasten",
      [context, props],
    );
  }

  /**
   * Play notes on an instrument's keys, strings or fingerboard: a melody, a
   * chord, or a whole score on a piano, a harp, a guitar or a cello.
   *
   * Use it when the notes are the act. Use `measureVoice` first to size the
   * phases, `chord` for a few given keys, `AutoMovieMotionHumanFoot.pedal` for
   * pedals and `AutoMovieMotionHumanTrace.along` for a bow.
   *
   * Each note's digit lies on its key or string at its onset and leaves after
   * its duration. Notes of one onset form a chord. A digit the note names is
   * kept, and the others are chosen as `measureVoice` reports.
   *
   * Result: the playing arms and hands, a contact window per note, the keys'
   * drives, and the events `note<n>` at each onset from 1. It reports the
   * defaults `press.hold` and `reach.margin`.
   *
   * Skill scatters onsets and the seed draws them, within the performer's timing
   * spread. The fingering never changes with them.
   *
   * Modeled on chords-db `src/db.js` (MIT) at
   * df06fa7b425cf5fd29485ff6591236b3557e3fac for a chord's frets and fingers. A
   * keyboard's fingering is `fingering`'s.
   *
   * @param context The occurrence's context.
   * @param props The instrument, its notes, the hands and the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} Each refusal of `measureVoice`, and
   *   `parameter` (axis `at`) when the notes end after the phases: lengthen them.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function voice<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IVoice<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanHand.voice",
      [context, props],
    );
  }

  /**
   * Read how notes are played without playing them: each note's hand, digit and
   * site, its fret on a fingerboard, and the passage's seconds.
   *
   * Use it before `voice` to size the phases. Nothing moves, and skill and seed
   * change nothing. A chord takes the voicing that spans the fewest frets, and a
   * passage the digits that move the hand least.
   *
   * Modeled on Automatic-Piano-Fingering (MIT) at
   * d0d2f433c926be5e89540cbafe38bf43820ad2d2 for keys and chords-db `src/db.js`
   * (MIT) at df06fa7b425cf5fd29485ff6591236b3557e3fac for frets.
   *
   * @param context The occurrence's context.
   * @param props The instrument, its notes and the hands that play.
   * @returns The voicing, or why there is none. `affordance` (axis
   *   `instrument.prop`) for a missing key or string site. `parameter` (axis
   *   `notes[i].pitch`) for a pitch the instrument lacks. `reach` (axis
   *   `notes[i]`) for a chord wider than the hand, with its widest span.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureVoice(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IMeasureVoice,
  ):
    | IAutoMovieMotionHumanHandVoiced
    | IAutoMovieMotionHumanMeasureFailure {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanHand.measureVoice",
      [context, props],
    );
  }

  /**
   * Read how long typing a text takes for this performer: each keystroke's
   * second since the typing starts, from the performer's skill.
   *
   * The first key is pressed 0.3 s after the start (provisional), and each
   * next after the interval between keystrokes of everyday typists, 60 / (34 *
   * 5) s for a novice to 60 / (79 * 5) s for an elite (Feit, Weir and Oulasvirta
   * 2016, How We Type, figure 3), scattered per key by the performer's seeded
   * draws, so the same seed gives the same times. No refusal.
   *
   * Modeled on Unity `AnimationCurve` keys at the keystroke times.
   *
   * @param context The occurrence's context.
   * @param props The text.
   * @returns The keystroke times and the whole length.
   */
  export function measureType(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IMeasureType,
  ): IAutoMovieMotionHumanHand.ITypeMeasure {
    const timing: ReturnType<typeof typeTextTiming> = typeTextTiming(
      { ...context, params: { keyboard: "", text: props.text } },
      props.text.length,
    );
    return { strokes: timing.times, seconds: timing.duration };
  }

  /**
   * Holds the fingers in a named shape (a fist, a flat palm, a point) over a
   * window, blended in and out.
   *
   * Use it for a hand whose fingers take a posture of their own, touching
   * nothing: a gesture, a ready hand before a grasp, a fist. For digits closed
   * on a prop or a body, use `close`, which solves the angles against the
   * site's solids; for a thumb-and-index pinch on a small item, use `pinch`.
   *
   * Inputs:
   *
   * - `shape`: `relaxed` (the hand at rest, every finger joint partly flexed),
   *   `flat` (every finger straight), `point` (the index straight, the others
   *   curled), `fist`, or `bridge` (a sprinter's set hand on its fingertips).
   * - `curl`: degrees of flexion added to every joint of the four fingers over
   *   the shape, the thumb unchanged; 0 when absent. A joint the curl takes
   *   past its range ends at the range, as the pose's range clamp holds every
   *   joint.
   * - `from` and `to`: instants of `phases`. The shape rises from the posture
   *   before the part over the window's first tenth from `from`, holds, and
   *   falls back over its last tenth to `to`; with `to` absent it rises over a
   *   tenth of the time to the action's end and is held to that end.
   *
   * Each joint is blended the way it moves: a ball joint as a rotation on the
   * shorter arc, a hinge angle by angle. The weight is the phases' minimum-jerk
   * influence (Flash and Hogan 1985); the shape's angles follow Jeannerod 1984,
   * where a hand's pre-shape is a posture of the fingers themselves.
   *
   * Result: one joint track per digit bone of the shape, its angles held and
   * its weight keyed at the window's ends and ramps, from `from` to `to`; no
   * event, slot claim or default. Skill and seed change nothing.
   *
   * @param context The occurrence's context.
   * @param props The phases, the hand, the shape, the curl and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} As the phases refuse a window that
   *   closes at or before it opens: name a `to` after `from`.
   */
  export function shape<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IShaping<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const opens: number = props.phases.at(props.from);
    const closes: number =
      props.to === undefined
        ? props.phases.duration
        : props.phases.at(props.to);
    const influence: IAutoMovieMotionInfluence =
      props.to === undefined
        ? {
            from: opens,
            to: closes,
            rise: RAMP * (closes - opens),
            fall: 0,
            peak: 1,
          }
        : props.phases.influence({ from: props.from, to: props.to });
    // A copy: the curl replaces entries of the shape's own table.
    const target: IAutoMovieMotionHumanPosture["joints"] = {
      ...HumanHandShape(props.side, props.shape),
    };
    const curl: number = props.curl ?? 0;
    if (curl !== 0)
      for (const digit of FINGERS)
        for (const bone of AutoMovieEngineKinematics.humanoidDigitBones(
          `${props.side}${digit}`,
        )) {
          const [flexion, abduction, twist] = target[bone] ?? [0, 0, 0];
          target[bone] = [flexion + curl, abduction, twist];
        }
    const bones: readonly AutoMovieHumanoidBone[] = Object.keys(
      target,
    ) as AutoMovieHumanoidBone[];
    return prepareHumanPart({
      tracks: bones.map(
        (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => {
          // The range clamp a curl past it ends at, once, since a fully
          // weighted replacement is written as it is.
          const kept: IAutoMovieJointPose = context.body.projection.values(
            bone,
            ...target[bone]!,
          );
          return prepareHumanJointTrack({
            from: opens,
            to: closes,
            ...influenceWeightKeys(influence),
            bone,
            blend: "replace",
            angles: [
              {
                type: "stop",
                time: opens,
                value: {
                  x: kept.flexion ?? 0,
                  y: kept.abduction ?? 0,
                  z: kept.twist ?? 0,
                },
              },
            ],
          });
        },
      ),
    });
  }

  /**
   * Closes the hand's digits on a solid at a planned grasp: the finger angles
   * at contact, solved, never authored.
   *
   * Use it where a law or an owner already has the hand's grasp (the wrist's
   * place and rotation) and needs the digits wrapped on the object there: a
   * handle, a rail, a bottle, a phone. It is pure: it plans no motion and
   * claims no channel; `close` wraps it into a part over a window, and a grip
   * owner calls it for each candidate grasp. For a thumb-and-index pinch on a
   * small item, use `pinch`; for a posture that touches nothing, `shape`.
   *
   * Inputs: `grip`, the grip kind (`power`, `lateral` and `two-hand` close the
   * four fingers then the thumb; `hook` the four fingers only; `precision` the
   * thumb, the index and the middle finger, the ring and little fingers
   * tucked); `hand`, the wrist joint's world point and the hand's world
   * rotation from rest at the grasp; `colliders`, the object's solids in the
   * world at that grasp; `from`, the finger angles the closure starts from, the
   * rest hand when absent (pass an open shape for a hand that opens before it
   * closes).
   *
   * Each closing digit curls proximal to distal until each phalanx, a capsule
   * of the body's own radius, first touches the object (Miller and Allen 2004,
   * IEEE Robot. Autom. Mag. 11(4):110), the fingers before the thumb so the
   * thumb closes over them (Napier 1956). On a bar the palm lies on, each
   * finger's knuckle abducts within its range so the finger closes square to
   * the bar's line, however obliquely the grasp lays it, and a thumb that would
   * start inside the bar starts from its base opened. On a slab thinner than a
   * phalanx (a phone), every phalanx stays behind the face away from the palm.
   *
   * Result: `joints`, the whole hand's angles, clinical degrees; `gaps`, each
   * closing digit's end distance to the object, metres, negative where the
   * digit ends inside it (a grasp the hand cannot take: reject it). The result
   * depends only on where the object sits in the hand; skill and seed change
   * nothing.
   *
   * Refusals: none. A grasp whose digit would end inside the object is
   * reported, not refused, because the caller is choosing among grasps: that
   * digit's `gaps` entry is negative. Reject that grasp and try another, as the
   * grip owner's candidate search does, or move the hand out from the object;
   * never write its `joints`.
   *
   * Source: Miller and Allen's auto-grasp stopping rule (2004), the fingers
   * before the thumb after Napier (1956).
   *
   * @param body The body.
   * @param props The hand, the grip kind, the hand's goal, the object's
   *   colliders and the start.
   * @returns The closed digit angles and each closing digit's gap, metres.
   * @throws {Error} When the body's profile declares no capsule on a closing
   *   digit's bone, so the digits have no colliders to close with.
   */
  export function closed(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IClosed,
  ): IAutoMovieMotionHumanGrip.ICloseResult {
    return closeHumanGrip(
      body,
      props.side,
      props.grip,
      props.hand,
      props.colliders,
      props.from,
      props.others,
    );
  }

  /**
   * Pinches a small box between the thumb pad and the index pad: where the box
   * sits in the hand, and the hand's joint angles.
   *
   * Use it to take a small item by two opposite faces with the fingertips (a
   * die, a coin on edge, a zipper's tab, a card's edge), then carry the
   * returned `item` frame as the box's rigid offset from the wrist and write
   * `joints` as the hand's shape. It is pure: it plans no motion and claims no
   * channel. For an item held in the palm, a handle or a rail, use `close`; for
   * a hand shape that touches nothing, use `shape`.
   *
   * Inputs: `item`, what is pinched, about 1 to 30 mm across for an adult hand:
   *
   * - `{ type: "width", width }`: two parallel faces `width` metres apart (a tab,
   *   a zip pull, a card's edge); the result places no box.
   * - `{ type: "box", box, support? }`: a box by its two x faces, `2 *
   *   box.halfExtents.x` apart; turn the item's shape so the faces to pinch are
   *   its x faces. `support` is the face the box rests on, in the box's own
   *   frame (its centre the origin), its normal square to x and pointing out of
   *   the box; absent for a box pinched in the air. To start from a world
   *   support plane, express it in the box's frame first.
   *
   * The thumb (its base's flexion, abduction and the twist that turns it to
   * face the fingers, then its two hinges) and the index (its knuckle's flexion
   * and abduction, then its two hinges) are solved together, by a damped
   * task-priority descent on the body's own kinematics, so the two pad normals
   * oppose, each points along the line between the pads, and the pads lie the
   * width apart, each within 1 mm of its face; the index's end joint follows
   * its middle joint at two thirds. The middle, ring and little fingers curl
   * into a fist, out of the way. About the pads' axis, the box is turned so its
   * support face (its +Y in the air) looks away from the side the hand fills
   * most. On a support, the box is set within the pinch by the least that keeps
   * every part of the hand 1 mm above the face it rests on, so the fingers
   * never reach into the table under the item.
   *
   * Result, relative to the wrist joint in the hand's rest frame: `joints`, the
   * whole hand's angles, clinical degrees; `contact`, the pads' midpoint,
   * metres; `axis`, the unit opposition axis from the index pad toward the
   * thumb pad (turn it onto the faces' normal to place the hand); and, for a
   * box, `item`, the box's frame, its x along `axis`. The result is the same
   * for the same body, side and item; skill and seed change nothing.
   *
   * Sources: pad-to-pad opposition, Napier 1956 (J. Bone Joint Surg. 38-B:902)
   * and Cutkosky 1989 (IEEE Trans. Robot. Autom. 5:269); the interphalangeal
   * coupling, Rijpkema and Girard 1991 (SIGGRAPH 25(4):339).
   *
   * @param body The body.
   * @param props The hand, the box and the face it rests on.
   * @returns The box's frame relative to the wrist and the hand's angles.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `item` where the pads
   *   cannot face each other across the width within the joints' ranges: pinch
   *   a narrower pair of faces, or take the item with `close`. `parameter` on
   *   `support` for a support face not square to the x faces: rest the box on a
   *   face square to them. `affordance` on `support` where clearing the support
   *   would take the pads off the faces, `feasible` the offset the faces allow:
   *   pinch a taller item, or lift it by another grip first.
   */
  export function pinch(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IPinch,
  ): IAutoMovieMotionHumanHand.IPinched {
    return HumanPinch.pinch(body, props);
  }

  /**
   * Closes the hand's digits on a site at an instant, holds them, and opens
   * them again: on a prop, on another performer, or on the performer's own
   * body.
   *
   * Use it in a law whose hand another part already brings to the site (a grip,
   * a reach): the hand arrives, the digits close on the solids there, hold
   * through the carry, the hold or the use, and open at a release (a handle, a
   * partner's wrist in a handshake, one's own forearm). For the closure's
   * angles alone (to rank grasps or test one), use `closed`; for a fingertip
   * pinch on a small item, `pinch`; for a posture touching nothing, `shape`.
   *
   * Inputs:
   *
   * - `target`: the site, `{ type: "site", entity, site }`. With `entity` a prop,
   *   the digits close on every solid of that prop where it is at that second.
   *   With `entity` another performer, they close on that performer's body
   *   colliders as displayed then. With `entity` absent (or the performer
   *   itself), they close on the performer's own colliders on the posture so
   *   far, the closing hand and its forearm left out.
   * - `grip`: the grip kind (`power`, `lateral`, `two-hand`, `hook`, `precision`,
   *   as `closed` closes each); a prop site's affordance's own grip when
   *   absent, else `power`.
   * - `at`: the instant the digits are closed. They start closing the defaults
   *   key `grip.closure` (seconds) earlier, or at the action's start if that is
   *   sooner.
   * - `until`: the instant they start to open, over the defaults key `grip.open`
   *   (seconds); held to the action's end when absent.
   * - `open`: the hand's aperture before the closure: from `open.from` the
   *   digits leave their angles for `open.shape`'s (`flat` when absent),
   *   peaking at the defaults key `grip.preshapePeak`'s share of the way to
   *   `at`, then close on the site by `at`, each digit within 900°/s, so a
   *   hand arriving on an arm or a handle opens over it rather than closing
   *   into it (the reach-to-grasp aperture, Jeannerod 1984). Absent, the
   *   digits close from where they are.
   *
   * The closed angles are solved once, at `at`, by `closed`: the hand where the
   * arm's goal beneath holds it at `at` (the last limb track of the parts the
   * context carries, `AutoMovieMotionHumanAuthoring.over`; the entry pose's
   * hand when none), the site's solids where they are at that second (the
   * performer's own on its entry pose), and the digits starting from their
   * entry angles. The digits blend from the motion beneath to those angles and
   * back, joint by joint, by a minimum-jerk weight; an aperture writes them
   * fully from its start until the opening.
   *
   * Result: one joint track per closing digit bone, keyed at the aperture's
   * start and peak (with `open`) and at the closure, from the start of closing
   * to the end of opening; the events `gripClosed` at `at` and `gripOpen` at
   * `until`; the defaults it read (`grip.closure`, `grip.open`,
   * `grip.preshapePeak`). Skill and seed change nothing.
   *
   * Source: the closure is Miller and Allen's auto-grasp stopping rule (2004,
   * IEEE Robot. Autom. Mag. 11(4):110), the fingers before the thumb (Napier
   * 1956).
   *
   * @param context The occurrence's context.
   * @param props The phases, the hand, the site, the grip kind and the window.
   * @param approach Fit the aperture and closure to one speed-bounded reach.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `target` for a prop
   *   with no solid: give the prop its shapes, or hold a hand shape with
   *   `shape`; `parameter` on `open.from` for an aperture that starts no
   *   earlier than the closure (fix: open at an earlier instant), and on `at`
   *   for an aperture too short to open and close within 900°/s, with the
   *   earliest closing instant (fix: allow more time before closing).
   * @throws {Error} When `entity` names neither a prop nor a performer of the
   *   performance.
   */
  export function close<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IClose<Instant>,
    approach?: IAutoMovieMotionHumanHand.IAperture,
  ): IAutoMovieMotionHumanPreparedPart {
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const closure: number = defaulted(context, "grip.closure", uses);
    const opening: number = defaulted(context, "grip.open", uses);
    const closed: number = props.phases.at(props.at);
    const opened: number =
      props.until === undefined
        ? props.phases.duration
        : props.phases.at(props.until);
    const closingFrom: number = Math.max(0, closed - closure);
    // A declared aperture opens the hand from its instant to its shape before
    // the closure, the path a grip's own approach takes.
    if (approach === undefined && props.open !== undefined) {
      const opensAt: number = props.phases.at(props.open.from);
      if (!(opensAt < closed))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "open.from",
          value: opensAt,
          feasible: { kind: "range", minimum: 0, maximum: closed, unit: "s", open: "maximum" },
          reason: `the hand would start opening at ${opensAt.toFixed(3)} s, not before it closes at ${closed.toFixed(3)} s`,
          fix: "open the hand at an instant before the one it closes at",
        });
    }
    const aperture: IAutoMovieMotionHumanHand.IAperture | undefined =
      approach ??
      (props.open === undefined
        ? undefined
        : {
            from: props.phases.at(props.open.from),
            peak: defaulted(context, "grip.preshapePeak", uses),
            joints: HumanHandShape(props.side, props.open.shape ?? "flat"),
          });
    const to: number =
      props.until === undefined
        ? props.phases.duration
        : Math.min(props.phases.duration, opened + opening);
    const solids: ISolids = solidsAt(context, props.target, props.side, closed);
    const entry: IAutoMovieMotionHumanPosture["joints"] =
      context.entry.posture.joints;
    const start: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const bone of digitBones(props.side))
      if (entry[bone] !== undefined) start[bone] = entry[bone]!;
    context.work?.({
      kind: "fit",
      operation: "closeHumanGrip",
      command: "AutoMovieMotionHumanHand.close",
    });
    const solved: IAutoMovieMotionHumanPosture["joints"] = closeHumanGrip(
      context.body,
      props.side,
      props.grip ?? solids.grip,
      wristAt(context, props.side, closed),
      solids.colliders,
      start,
    ).joints;
    const target: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const bone of digitBones(props.side))
      if (solved[bone] !== undefined) target[bone] = solved[bone]!;
    const peak: number | undefined =
      aperture === undefined
        ? undefined
        : aperturePeak(aperture, entry, target, closed, closure);
    return prepareHumanPart({
      tracks: (Object.keys(target) as AutoMovieHumanoidBone[]).map(
        (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => {
          const held: DigitAngles = target[bone]!;
          const keys: AutoMovieEngineMotionKeyCurve.IVectorKey[] =
            aperture === undefined || peak === undefined
              ? [{ type: "stop", time: closingFrom, value: vector(held) }]
              : [
                  {
                    type: "stop",
                    time: aperture.from,
                    value: vector(entry[bone] ?? [0, 0, 0]),
                  },
                  {
                    type: "stop",
                    time: peak,
                    value: vector(
                      aperture.joints[bone] ?? entry[bone] ?? [0, 0, 0],
                    ),
                  },
                  { type: "stop", time: closed, value: vector(held) },
                  ...(to > closed
                    ? [
                        {
                          type: "stop" as const,
                          time: to,
                          value: vector(held),
                        },
                      ]
                    : []),
                ];
          return prepareHumanJointTrack({
            from: aperture?.from ?? closingFrom,
            to,
            ...influenceWeightKeys(
              aperture === undefined
                ? {
                    from: closingFrom,
                    to,
                    rise: closed - closingFrom,
                    fall: to - Math.min(opened, to),
                    peak: 1,
                  }
                : {
                    from: aperture.from,
                    to,
                    rise: 0,
                    fall: to - Math.min(opened, to),
                    peak: 1,
                  },
            ),
            bone,
            blend: "replace",
            angles: keys,
          });
        },
      ),
      events: [
        { name: "gripClosed", share: closed / props.phases.duration },
        ...(props.until === undefined
          ? []
          : [{ name: "gripOpen", share: opened / props.phases.duration }]),
      ],
      defaults: uses,
    });
  }

  /**
   * Turns a named hand orientation (where the fingers point, where the palm
   * faces) into the hand's rotation from its rest.
   *
   * Use it when a law needs a hand rotation to pass as a goal's or a frame
   * target's rotation, instead of building a quaternion: "fingers ahead, palm
   * down" for a hand laid on a table, "fingers up, palm forward" for a stop
   * sign. For a hand whose rotation follows a prop's site, take the rotation
   * from that site's frame instead.
   *
   * Inputs: `facing.fingers` and `facing.palm`, each a direction
   * (`IAutoMovieMotionHumanHand.Direction`): an axis name (`out`, away from the
   * midline on this hand's side, `in`, `up`, `down`, `forward`, `back`), a
   * share of the way between two axes, or explicit `out`/`up`/`forward`
   * components with their source. They are read with the performer facing +Z
   * (+X its left, +Y up), so one facing serves both hands; compose the
   * performer's heading yaw on the result. The palm's direction is made square
   * to the fingers' (its component along them is removed), so a palm named only
   * roughly across the fingers still gives one rotation.
   *
   * Result: the rotation from the hand's rest (left fingers +X, right fingers
   * −X, both palms −Y), the form an arm goal's `rotation` takes. Pure; skill
   * and seed change nothing.
   *
   * @param props The hand and the facing.
   * @returns The rotation from rest, floor frame.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `facing` where the
   *   fingers and the palm are named along one line: name a palm direction
   *   across the fingers'.
   */
  export function facing(
    props: IAutoMovieMotionHumanHand.IFacingProps,
  ): IAutoMovieQuaternion {
    const fingers: IAutoMovieVector3 = HumanHandDirection(
      props.side,
      0,
      props.facing.fingers,
    );
    const palm: IAutoMovieVector3 = HumanHandDirection(
      props.side,
      0,
      props.facing.palm,
    );
    if (
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.cross(
          AutoMovieEngineVector3.normalize(fingers),
          AutoMovieEngineVector3.normalize(palm),
        ),
      ) < PARALLEL
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "facing",
        value: `${JSON.stringify(props.facing.fingers)} / ${JSON.stringify(props.facing.palm)}`,
        reason:
          "the fingers and the palm are named along one line, which leaves the hand's turn about it unstated",
        fix: "name a palm direction across the fingers' direction",
      });
    return HumanHand.rotation(props.side, { fingers, palm });
  }

  /**
   * The rotation one hand keeps while it presses a row of sites: the fingers
   * toward the site from the body's root, laid across the site's normal, and
   * the palm against the normal.
   *
   * Use it before `pressWrist`, with the hand's first site, so every press of
   * the row is made under one attitude of the hand. Where the directions are
   * named by the performer's axes instead, use `facing`. A site straight along
   * its own normal from the root turns the fingers to +Z. Skill and seed change
   * nothing. No refusal.
   *
   * @param props The hand, the root and the site.
   * @returns The rotation from the hand's rest, world.
   */
  export function pressFacing(
    props: IAutoMovieMotionHumanHand.IPressFacing,
  ): IAutoMovieQuaternion {
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      props.point,
      props.from,
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      toward,
      props.normal,
      -AutoMovieEngineVector3.dot(toward, props.normal),
    );
    return HumanHand.rotation(props.side, {
      fingers:
        AutoMovieEngineVector3.length(along) > 0
          ? along
          : { x: 0, y: 0, z: 1 },
      palm: AutoMovieEngineVector3.scale(props.normal, -1),
    });
  }

  /**
   * Where the wrist stands for a press: the hand turned as given, the pressing
   * digit straight, its surface over the site at the hover height and advanced
   * along the digit by what its swing down to the site's bottom shortens its
   * reach.
   *
   * Use it to place the arm's goal over a key at each press of a run. For a
   * surface laid on a frame with no press, use `wrist`.
   *
   * A straight digit of length r from its first joint, swung down by the hover
   * height and the key's travel d, reaches sqrt(r² − d²) ahead of that joint,
   * not r, so the knuckle advances along the digit by what the chord loses; an
   * oblique digit also drops along its own axis by d times its slope to the
   * site's normal. One straight-digit measure and one closed form per call.
   * Skill and seed change nothing.
   *
   * @param body The performer.
   * @param props The hand, the rotation it keeps and the hover height.
   * @param press The digit, the site's point and normal and the key's travel.
   * @returns The wrist's point, world metres.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `digit` for a digit
   *   the rig lacks, with those it has: press with a digit the hand has.
   */
  export function pressWrist(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IPressWrist,
    press: IAutoMovieMotionHumanHand.ISitePress,
  ): IAutoMovieVector3 {
    const digit: IStraightDigit | undefined = straightDigit(
      body,
      props.side,
      props.rotation,
      press.digit,
    );
    if (digit === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "digit",
        value: press.digit,
        feasible: {
          kind: "alternatives",
          values: FIRST_JOINTS.filter(
            ([surface]: ISurfaceJoint): boolean =>
              straightDigit(body, props.side, props.rotation, surface) !==
              undefined,
          ).map(([surface]: ISurfaceJoint): string => surface),
        },
        reason: `the ${props.side} hand has no ${press.digit} to press with`,
        fix: "press with a digit the hand has",
      });
    const drop: number = props.hover + press.travel;
    const slope: number = AutoMovieEngineVector3.dot(digit.along, press.normal);
    const tangentSquared: number = drop * drop * Math.max(0, 1 - slope * slope);
    const advance: number =
      digit.length -
      drop * slope -
      Math.sqrt(Math.max(0, digit.length * digit.length - tangentSquared));
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.addScaled(
        AutoMovieEngineVector3.addScaled(press.point, press.normal, props.hover),
        digit.along,
        advance,
      ),
      digit.surface,
    );
  }

  /**
   * The hand's shape while one digit presses: that digit straight, as the flat
   * hand holds it, and every other digit in the first of relaxed, flat and
   * curled that clears the pressed plane by the hover height.
   *
   * Use it with `press`, whose digit fit takes the straight digit down. For a
   * shape held over a window, use `shape`.
   *
   * A digit no shape clears takes the shape that clears most, with a goal on
   * the hand that lifts its tip to the hover height. One measure per digit and
   * shape per call. Skill and seed change nothing. No refusal.
   *
   * @param body The performer.
   * @param props The hand and the hover height.
   * @param press The digit, the wrist and the site's point and normal.
   * @returns The digits' angles and lifting goals.
   */
  export function pressShape(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IPressShape,
    press: IAutoMovieMotionHumanHand.IShapedPress,
  ): IAutoMovieMotionHumanHand.IPressShaped {
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(press.wrist.rotation),
      press.normal,
    );
    const clearance: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(press.wrist.point, press.point),
      press.normal,
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    const lifted: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
    for (const finger of PRESS_FINGERS) {
      const goal: AutoMovieHumanDigit = `${props.side}${PRESS_DIGITS[finger]}`;
      if (press.digit.startsWith(finger)) {
        Object.assign(joints, digitAngles(props.side, goal, "flat"));
        continue;
      }
      const heights: readonly IClearance[] = PRESS_SHAPES.map(
        (shape: IAutoMovieMotionHumanHand.Shape): IClearance => {
          const tip: IAutoMovieVector3 = HumanHand.offset(
            body,
            props.side,
            `${finger}Tip`,
            shape,
          ).point;
          return {
            joints: digitAngles(props.side, goal, shape),
            tip,
            height: clearance + AutoMovieEngineVector3.dot(tip, up),
          };
        },
      );
      const clearest: IClearance =
        heights.find((read: IClearance): boolean => read.height >= props.hover) ??
        heights.reduce(
          (best: IClearance, read: IClearance): IClearance =>
            read.height > best.height ? read : best,
        );
      Object.assign(joints, clearest.joints);
      if (clearest.height < props.hover)
        lifted[goal] = {
          on: `${props.side}Hand`,
          surface: "tip",
          point: AutoMovieEngineVector3.addScaled(
            clearest.tip,
            up,
            props.hover - clearest.height,
          ),
        };
    }
    return { joints, lifted };
  }

  /**
   * Presses one fingertip down on a key or a button and lets it back up, while
   * the arm holds the hand over it.
   *
   * Use it for a key, a button, a string or a switch pressed by one digit, in a
   * law whose arm part keeps the hand hovering over the target (a reach, a
   * hold). For a whole hand pushing a surface, move the arm with a reach
   * instead; for which digit plays which note of a sequence, use `fingering`
   * first.
   *
   * Inputs:
   *
   * - `digit`: the pressing surface, a digit's tip or pad (`indexTip`,
   *   `thumbPad`, ...).
   * - `target`: the key's frame, read at every second; its origin on the key's
   *   top and its +Y out of the key, so the digit faces against +Y.
   * - `travel`: how far the key goes down, metres, positive.
   * - `from`, `at`, `until`, `to`: the instants the tip, resting on the key,
   *   starts down; is fully down; starts to lift; and is back up. With `until`
   *   absent the key is held down for the defaults key `press.hold` (a
   *   keypress's measured duration, key down to key up); with `to` absent the
   *   lift takes as long as the descent did.
   *
   * The digit's surface is asked onto the key's point lowered by the travel
   * times a minimum-jerk depth (Flash and Hogan 1985), facing against the key's
   * +Y. The digit is fitted once at each of `from`, `at`, the lift and `to`,
   * from where the arm's goal beneath holds the hand there
   * (`AutoMovieMotionHumanAuthoring.over`; the entry pose's hand when none).
   *
   * - `drive`: the articulation of the target's prop the press moves on its
   *   straight depth from the entry value to its declared `travel` and back.
   *   Use {@link driveHeld} when a digit follows a joint on a held prop.
   *
   * Result: one joint track per bone of the digit from `from` to `to`, keyed
   * at the four instants; with `drive`, the articulation's drive keyed there
   * too; the events `pressed` at `at` and `lifted` when the lift starts;
   * `press.hold` reported when it was read. Skill and seed change nothing.
   *
   * @param context The occurrence's context.
   * @param props The phases, the hand, the digit, the target, the travel and
   *   the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `at` where it is not
   *   after `from`: name the fully-down instant after the start. `parameter` on
   *   `travel` for a travel that is not positive: give the key's travel in
   *   metres. With `drive`, `parameter` on `target` for a target that is not a
   *   prop's site: press a site of that prop; `affordance` on `drive` for an
   *   articulation the prop does not declare with a travel: name one it does.
   */
  export function press<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IPress<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pressing(
      context,
      props,
      [{ digit: props.digit, target: props.target, travel: props.travel }],
      "",
      props.drive,
      "AutoMovieMotionHumanHand.press",
    );
  }

  /**
   * Drives the hinge or slider of a held prop with the pad of one digit. Use it
   * for a lever, a trigger or a scissor grip already in the holding hand. Use
   * {@link press} for a straight press on a separate surface or
   * `AutoMovieMotionHumanGrip.drive` for an operation with the other arm.
   *
   * `prop` is already gripped by `side`. Stage the named `by.digit` on
   * `by.site` with that grip. The site must ride the articulation. Its pad
   * follows the joint in the hand's frame, whether the wrist stays still or
   * moves during the act. The joint moves from its entry value at `from` to its
   * declared `travel` at `at`, holds to `until` and returns at `to`. The phases
   * name these instants in seconds with `from < at <= until < to`. Travel is in
   * degrees about the hinge's +Y or metres along a slider's +X.
   *
   * Result: one joint track per bone of the digit, its angles fitted once at
   * each of the four instants on the pad's place in the hand, and the
   * articulation's drive keyed there; the arm stays free. The moves follow
   * minimum jerk (Flash and Hogan 1985). Skill and seed keep the given
   * instants and travel.
   *
   * Refuses on `prop` if the hand does not have the prop. Take it first.
   * Refuses on `by.site` if the contact does not ride a hinge or a slider whose
   * travel is declared. Name the contact on the driven joint. Refuses on `at`
   * for an unordered window. Move the instants into the given order.
   *
   * @param context The occurrence's context.
   * @param props The prop, holding hand, digit and articulation's window.
   * @returns The part.
   */
  export function driveHeld<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IDriveHeld<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { phases, prop, side, by } = props;
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      side,
      prop,
    );
    const contact: IAutoMovieAffordance | undefined = held.affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === by.site,
    );
    const joint: IAutoMovieAffordance | undefined = held.affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === contact?.rides,
    );
    if (
      joint === undefined ||
      joint.travel === undefined ||
      (joint.kind !== "hinge" && joint.kind !== "slider")
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "by.site",
        value: by.site,
        reason:
          "the digit needs a site riding a hinge or slider that declares its travel",
        fix: "name the contacted site on the prop's driven joint",
      });
    const from: number = phases.at(props.from);
    const at: number = phases.at(props.at);
    const until: number = phases.at(props.until);
    const to: number = phases.at(props.to);
    if (!(from < at && at <= until && until < to))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "at",
        value: [from, at, until, to],
        reason: "the joint needs a positive movement and return window",
        fix: "give instants in the order from < at <= until < to",
      });
    const rest: number =
      context.prop(prop).state?.(context.start)?.[joint.id] ?? 0;
    const declared: number = joint.travel;
    // The joint rests at `from` and `to` and stands at its travel from `at`
    // to `until`, stops all, so it moves minimum-jerk between.
    const stops: { time: number; value: number }[] = [
      { time: from, value: rest },
      { time: at, value: declared },
      ...(until === at ? [] : [{ time: until, value: declared }]),
      { time: to, value: rest },
    ];
    const valueAt: Map<number, number> = new Map(
      stops.map(
        (stop: { time: number; value: number }): [number, number] => [
          stop.time,
          stop.value,
        ],
      ),
    );
    // The pad's goal on the hand at each stop: the contact ridden at that
    // stop's travel.
    const digits: (
      seconds: number,
    ) => Partial<Record<AutoMovieHumanDigit, IAutoMovieHumanDigitGoal>> =
      heldDigits(
        context,
        held,
        [{ articulation: joint.id, to: declared, by }],
        [
          {
            prop,
            articulation: joint.id,
            from: from / phases.duration,
            to: to / phases.duration,
            travel: (seconds: number): number => valueAt.get(seconds) ?? rest,
          },
        ],
      );
    return prepareHumanPart({
      tracks: digitTracks(
        context,
        stops.map(
          (stop: { time: number; value: number }): IDigitKey => ({
            time: stop.time,
            digits: digits(stop.time),
          }),
        ),
        "AutoMovieMotionHumanHand.driveHeld",
      ),
      drives: [
        {
          prop,
          articulation: joint.id,
          travel: prepareHumanCurve({
            type: "scalar",
            keys: stops.map(
              (stop: {
                time: number;
                value: number;
              }): AutoMovieEngineMotionKeyCurve.IKey => ({
                type: "stop",
                time: stop.time,
                value: stop.value,
              }),
            ),
          }),
        },
      ],
    });
  }

  /**
   * Presses several fingertips of one hand down at once, each on its own key or
   * string, and lets them back up together: a chord on a keyboard, two strings
   * stopped on a fretboard.
   *
   * Use it where one hand holds two or more digits down over the same window,
   * in a law whose arm part keeps the hand over the keys (a reach). A single
   * digit is `press`; two hands are one `chord` each, since each hand's digits
   * are one finger channel.
   *
   * Inputs:
   *
   * - `keys`: at least one, each a different `digit` (a tip or a pad), its
   *   `target` (the key's frame, read at every second: its origin on the key's
   *   top, +Y out of the key) and its `travel` (how far that key goes down,
   *   metres, positive; a fretted string's depth to the fret).
   * - `from`, `at`, `until`, `to`: as `press` takes them, shared by every key.
   *
   * Each digit's surface is asked onto its key's point lowered by its travel
   * times one minimum-jerk depth (Flash and Hogan 1985), facing against the
   * key's +Y, fitted at the four instants as `press` fits its digit.
   *
   * Result: one joint track per bone of every key's digit from `from` to
   * `to`, keyed at the four instants; the events `pressed` at `at` and
   * `lifted` when the lift starts; `press.hold` reported when it was read.
   * Skill and seed change nothing.
   *
   * @example
   *   // An E minor shape's two fretted strings, held by index and middle.
   *   AutoMovieMotionHumanHand.chord(context, {
   *     phases,
   *     side: "left",
   *     from: "reach",
   *     at: "stop",
   *     until: "release",
   *     keys: [
   *       { digit: "middleTip", target: fret2String5, travel: 0.002 },
   *       { digit: "ringTip", target: fret2String4, travel: 0.002 },
   *     ],
   *   });
   *
   * @param context The occurrence's context.
   * @param props The phases, the hand, the keys and the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `keys` for no key:
   *   name at least one. `parameter` on `keys[i].digit` for a digit two keys
   *   name: give each key its own digit. `parameter` on `keys[i].travel` for a
   *   travel that is not positive: give the key's travel in metres. `parameter`
   *   on `at` where it is not after `from`: name the fully-down instant after
   *   the start.
   */
  export function chord<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IChord<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    if (props.keys.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "keys",
        value: 0,
        reason: "a chord presses at least one key",
        fix: "name at least one key",
      });
    const seen: Set<IAutoMovieMotionHumanHand.DigitSurface> = new Set();
    props.keys.forEach(
      (key: IAutoMovieMotionHumanHand.IChordKey, i: number): void => {
        const finger: string = DIGIT_SURFACES[key.digit][0];
        if (
          [...seen].some(
            (digit: IAutoMovieMotionHumanHand.DigitSurface): boolean =>
              DIGIT_SURFACES[digit][0] === finger,
          )
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `keys[${i}].digit`,
            value: key.digit,
            reason: `an earlier key of the chord is pressed by the ${finger.toLowerCase()} too`,
            fix: "give each key its own digit",
          });
        seen.add(key.digit);
      },
    );
    return pressing(
      context,
      props,
      props.keys,
      "keys",
      undefined,
      "AutoMovieMotionHumanHand.chord",
    );
  }

  /**
   * Chooses which finger plays each note of a piano passage, or strikes each
   * key of typed text: the fingering a pianist or a touch typist would use.
   *
   * Use it before pressing: it says which hand and digit `press` each note or
   * key with. It is pure; it plans no motion. A piano passage is a single
   * melodic line for one hand; a chord, or a passage with a leap no two fingers
   * span, is split by the law into calls of its own. Typed text takes both
   * hands at once.
   *
   * Inputs, by `type`:
   *
   * - `piano`: `side`, the hand; `notes`, in time order, each with its `pitch` (a
   *   MIDI note number; its pitch class tells a black key from a white one).
   * - `typing`: `keystrokes`, in time order, each a lower-case character printed
   *   on a US QWERTY key, or " " for the space bar, and the instant it is
   *   struck.
   * - `sites`: `contacts`, presses on a prop's sites in time order, each
   *   with its digit and hand when the law fixes them; `side`, the hand for a
   *   contact that names none. A free contact takes the digit on the path that
   *   keeps the wrist's travel between one hand's consecutive presses least
   *   (ElKoura and Singh 2003, Handrix, SCA), read on the sites' frames at
   *   the action's start; ties go to the smaller finger, earliest first.
   *
   * A piano fingering is the one of least difficulty under the twelve rules of
   * Parncutt, Sloboda, Clarke, Raekallio and Desain (1997, Music Perception
   * 14(4):341-382), ported whole with their spans (Table 1 and the appendix's
   * matrices) and every rule weighted 1: stretch, small and large span,
   * position-change count and size, weak finger, three-four-five,
   * three-to-four, four-on-black, thumb-on-black, five-on-black and
   * thumb-passing. Consecutive notes take different fingers; the left hand
   * reads the right hand's spans with each interval mirrored. Of equal
   * difficulties the smaller finger is taken, earliest first.
   *
   * A typing fingering is touch typing's (Feit, Weir and Oulasvirta 2016, CHI):
   * the fingers rest on `a s d f` and `j k l ;`, each striking the keyboard
   * column above and below its home key, the index fingers also the inner
   * column, the little fingers every key outward, a digit key the column of the
   * letter below and to its right, and the space bar the right thumb.
   *
   * Result: one assignment per note or keystroke in order: its hand, its digit
   * (the finger's tip, `thumbTip` to `littleTip`) and, for typing, the finger's
   * home key. Skill and seed change nothing.
   *
   * @param context The occurrence's context.
   * @param props The passage or the keystrokes.
   * @returns One assignment per note or keystroke, in order.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `notes[i].pitch` for a
   *   note without a pitch: give every note its MIDI pitch. `parameter` on
   *   `notes`, with the leap's first note, where no two fingers span a leap
   *   within their practical span: split the passage at the leap. `parameter`
   *   on `keystrokes[i].key` for a key that is not one lower-case character of
   *   a US QWERTY key or the space bar: type a shifted character as its
   *   unshifted key.
   */
  export function fingering<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IFingering<Instant>,
  ): readonly IAutoMovieMotionHumanHand.IAssignment[] {
    if (props.type === "sites")
      return fingerContacts(context, props);
    if (props.type === "typing")
      return props.keystrokes.map(
        (
          stroke: IAutoMovieMotionHumanHand.IKeystroke<Instant>,
          note: number,
        ): IAutoMovieMotionHumanHand.IAssignment => {
          const finger: HumanTyping.IFinger | undefined = HumanTyping.finger(
            stroke.key,
          );
          if (finger === undefined)
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: `keystrokes[${note}].key`,
              value: stroke.key,
              reason:
                "the key is not one lower-case character printed on a US QWERTY key, nor the space bar",
              fix: 'name the unshifted key, one lower-case character, or " " for the space bar',
            });
          return { note, ...finger };
        },
      );
    const pitches: number[] = [];
    props.notes.forEach(
      (note: IAutoMovieMotionHumanHand.INote, i: number): void => {
        if (note.pitch === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `notes[${i}].pitch`,
            value: i,
            reason:
              "a fingering is chosen from the notes' pitches, and this note has none",
            fix: "give every note its MIDI pitch",
          });
        pitches.push(note.pitch);
      },
    );
    const fingered: HumanFingering.IFingered | null = HumanFingering.fingered(
      props.side,
      pitches,
    );
    if (fingered === null) {
      const k: number = pitches.findIndex(
        (p: number, i: number): boolean =>
          i + 1 < pitches.length &&
          [1, 2, 3, 4, 5].every((f: number): boolean =>
            [1, 2, 3, 4, 5].every(
              (g: number): boolean =>
                HumanFingering.spans(
                  f,
                  g,
                  (props.side === "left" ? -1 : 1) * (pitches[i + 1]! - p),
                ) === Infinity,
            ),
          ),
      );
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "notes",
        value: k,
        reason: `no two fingers of one hand span the leap from note ${k} to note ${k + 1} without moving the hand`,
        fix: "split the passage at the leap and finger each part with its own call",
      });
    }
    return fingered.fingers.map(
      (
        finger: number,
        note: number,
      ): IAutoMovieMotionHumanHand.IAssignment => ({
        note,
        side: props.side,
        digit: TIPS[finger - 1]!,
      }),
    );
  }
}

/*
 * The digit of each contact, finger by finger and hand by hand, with the hand
 * turned once for its first site.
 */
function fingerContacts(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHandSites,
): readonly IAutoMovieMotionHumanHand.IAssignment[] {
  const hover: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "press.hover",
  }).value;
  const travel: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "press.travel",
  }).value;
  const presses: readonly IContactPress[] = props.contacts.map(
    (
      contact: IAutoMovieMotionHumanHand.ISiteContact,
      note: number,
    ): IContactPress => {
      const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
        context,
        { target: contact.target, seconds: 0 },
      );
      return {
        note,
        side: contact.side ?? props.side ?? "right",
        point: frame.position,
        normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
        travel: contact.travel ?? travel,
        ...(contact.digit === undefined ? {} : { digit: contact.digit }),
      };
    },
  );
  return SIDES.flatMap(
    (
      side: AutoMovieHumanSide,
    ): readonly IAutoMovieMotionHumanHand.IAssignment[] => {
      const hand: readonly IContactPress[] = presses.filter(
        (press: IContactPress): boolean => press.side === side,
      );
      if (hand.length === 0) return [];
      return fingerSites(
        context.body,
        hand,
        {
          side,
          hover,
          rotation: AutoMovieMotionHumanHand.pressFacing({
            side,
            from: context.entry.posture.root,
            point: hand[0]!.point,
            normal: hand[0]!.normal,
          }),
        },
      ).map(
        (
          digit: IAutoMovieMotionHumanHand.DigitSurface,
          i: number,
        ): IAutoMovieMotionHumanHand.IAssignment => ({
          note: hand[i]!.note,
          side,
          digit,
        }),
      );
    },
  ).sort(
    (
      a: IAutoMovieMotionHumanHand.IAssignment,
      b: IAutoMovieMotionHumanHand.IAssignment,
    ): number => a.note - b.note,
  );
}

/* A contact as pressed: its hand, its site and its place in the sequence. */
interface IContactPress extends IAutoMovieMotionHumanHand.IPressSite {
  note: number;
  side: AutoMovieHumanSide;
  digit?: IAutoMovieMotionHumanHand.DigitSurface;
}

/* The hands, left first. */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/* The sine below which the fingers' and the palm's directions are one line. */
const PARALLEL: number = 1e-6;

/* Each finger's tip, 1 (the thumb) to 5 (the little finger). */
const TIPS: readonly IAutoMovieMotionHumanHand.DigitSurface[] = [
  "thumbTip",
  "indexTip",
  "middleTip",
  "ringTip",
  "littleTip",
];

/* A shape's ramp as a share of its window: the phases' default influence ramp. */
const RAMP: number = 0.1;

/* The four fingers a shape's curl flexes; the thumb keeps the shape's angles. */
const FINGERS: readonly ["Index", "Middle", "Ring", "Little"] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
];

/* Every digit of a hand, in closing order. */
const DIGITS: readonly IAutoMovieMotionHumanGrip.Digit[] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
  "Thumb",
];

/*
 * The solids a site's closure reads, placed at an action second: a prop's
 * shapes on its frame; another performer's colliders on their displayed
 * bones; or the acting performer's own colliders on its entry pose, without
 * the closing hand and its forearm. A prop's site names its grip.
 */
interface ISolids {
  grip: AutoMovieGripKind;
  colliders: IAutoMovieCurlChainUntilContact.ICollider[];
}

function solidsAt(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetSite,
  side: AutoMovieHumanSide,
  seconds: number,
): ISolids {
  const entity: string = target.entity ?? context.subject;
  if (entity === context.subject) {
    const own: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>([
        `${side}Hand`,
        `${side}LowerArm`,
        ...DIGITS.flatMap(
          (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
            AutoMovieEngineKinematics.humanoidDigitBones(`${side}${digit}`),
        ),
      ]);
    return {
      grip: "power",
      colliders: placed(
        HumanColliderPlacement(
          context.body,
          humanFrameScope.posed(context.body, context.entry.posture),
        ).filter(
          (part: IHumanColliderPlacementPlaced): boolean =>
            !own.has(part.bone),
        ),
      ),
    };
  }
  const prop: IAutoMovieMotionHumanPropReader | undefined = readProp(
    context,
    entity,
  );
  if (prop !== undefined) {
    const shapes: readonly IAutoMoviePhysicalShape[] = prop.prop.shapes ?? [];
    if (shapes.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "target",
        value: entity,
        reason: "the prop has no solid for the digits to close on",
        fix: "give the prop its physical shapes, or hold a hand shape with `shape`",
      });
    const frame: IAutoMovieRigidTransform = prop.frame(context.start + seconds);
    return {
      grip:
        prop.prop.affordances?.find(
          (a: IAutoMovieAffordance): boolean => a.id === target.site,
        )?.grip ?? "power",
      colliders: shapes.map(
        (
          shape: IAutoMoviePhysicalShape,
        ): IAutoMovieCurlChainUntilContact.ICollider => ({ shape, frame }),
      ),
    };
  }
  const performer: IAutoMovieMotionHumanPerformerReader =
    context.performer(entity);
  return {
    grip: "power",
    colliders: placed(
      HumanColliderPlacement(
        performer.body,
        performer.bones(context.start + seconds),
      ),
    ),
  };
}

/* The bones of a hand's five digits, the thumb last. */
function digitBones(side: AutoMovieHumanSide): AutoMovieHumanoidBone[] {
  return DIGITS.flatMap(
    (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
      AutoMovieEngineKinematics.humanoidDigitBones(`${side}${digit}`),
  );
}

/*
 * Where a hand is at a second: the wrist goal of the arm's limb track
 * beneath, carried into the world from its input's frame, or the entry
 * pose's hand bone where no part beneath writes the arm then.
 */
function wristAt(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  seconds: number,
): IAutoMovieMotionHumanHand.IWrist {
  const beneath: IHumanLimbBeneath | undefined = humanLimbBeneath(
    context,
    `${side}Arm`,
    seconds,
  );
  if (beneath === undefined) {
    const bone: IAutoMovieResolvedBone = humanFrameScope
      .posed(
        context.body,
        context.entry.posture,
        new Set<AutoMovieHumanoidBone>([`${side}Hand`]),
      )
      .get(`${side}Hand`)!;
    return { point: bone.worldPosition, rotation: bone.worldRotation };
  }
  const goal: IHumanLimbBeneathGoal = humanLimbBeneathGoal(
    context,
    beneath,
    seconds,
  );
  return {
    point: goal.world,
    rotation:
      goal.frame === undefined
        ? goal.rotation
        : AutoMovieEngineQuaternion.multiply(goal.frame.rotation, goal.rotation),
  };
}

/* Clinical angles as a key's vector: flexion, abduction and twist. */
function vector(angles: DigitAngles): IAutoMovieVector3 {
  return { x: angles[0], y: angles[1], z: angles[2] };
}

/* A prop of the performance, or none where the subject names no prop. */
function readProp(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMovieMotionHumanPropReader | undefined {
  try {
    return context.prop(subject);
  } catch {
    return undefined;
  }
}

/* Placed collider segments as closure colliders. */
function placed(
  parts: readonly IHumanColliderPlacementPlaced[],
): IAutoMovieCurlChainUntilContact.ICollider[] {
  return parts.flatMap(
    (
      part: IHumanColliderPlacementPlaced,
    ): IAutoMovieCurlChainUntilContact.ICollider[] =>
      part.shapes.map(
        (
          shape: IAutoMoviePhysicalShape,
        ): IAutoMovieCurlChainUntilContact.ICollider => ({
          shape,
          frame: part.pose,
        }),
      ),
  );
}

/* A numeric default's value for this occurrence, its use recorded. */
function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  uses.push(valued.use);
  // Every key read here holds a number; only the recourse ladder holds a list.
  return typeof valued.value === "number" ? valued.value : 0;
}

/*
 * The drive of the pressed site's articulation: from its state at the
 * action's start to its declared travel and back, keyed at the press's
 * stops, so it follows the digit's minimum-jerk depth (Flash and Hogan 1985).
 * Refuses `parameter` on `target` for a target that is not a prop's site, and
 * `affordance` on `drive` for an articulation the prop does not declare with
 * a travel.
 */
function pressDrive(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  articulation: string,
  stops: readonly IPressStop[],
): IAutoMovieMotionHumanPreparedDrive {
  if (target.type !== "site" || target.entity === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "target",
      value: target.type,
      reason:
        "a press drives an articulation only on a site of the prop that carries it",
      fix: "press a site of the prop whose articulation it drives",
    });
  const reader: IAutoMovieMotionHumanPropReader = context.prop(target.entity);
  const declared: number | undefined = reader.prop.affordances?.find(
    (a: IAutoMovieAffordance): boolean => a.id === articulation,
  )?.travel;
  if (declared === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "drive",
      value: articulation,
      reason: `${target.entity} declares no articulation ${articulation} with a travel`,
      fix: "name an articulation the prop declares with its travel",
    });
  const rest: number = reader.state?.(context.start)?.[articulation] ?? 0;
  return {
    prop: target.entity,
    articulation,
    travel: prepareHumanCurve({
      type: "scalar",
      keys: stops.map(
        (stop: IPressStop): AutoMovieEngineMotionKeyCurve.IKey => ({
          type: "stop",
          time: stop.time,
          value: rest * (1 - stop.depth) + declared * stop.depth,
        }),
      ),
    }),
  };
}

/*
 * Digit goals at keys as joint tracks of their digits' bones, keyed there:
 * each key's goals fitted once on the entry pose by the digit fit
 * (`HumanDigitFit.fitted`), so a goal is given in the entry hand's frame,
 * or on a bone (`on`). The tracks run from the first key to the last.
 */
function digitTracks(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IDigitKey[],
  command: string,
): IAutoMovieMotionHumanPreparedJoint[] {
  const fitted: IAutoMoviePose[] = keys.map((key: IDigitKey): IAutoMoviePose => {
    context.work?.({ kind: "fit", operation: "HumanDigitFit.fitted", command });
    return HumanDigitFit.fitted(context.body, context.entry.pose, key.digits);
  });
  const bones: AutoMovieHumanoidBone[] = [
    ...new Set<AutoMovieHumanDigit>(
      keys.flatMap((key: IDigitKey): AutoMovieHumanDigit[] =>
        Object.keys(key.digits) as AutoMovieHumanDigit[],
      ),
    ),
  ].flatMap((digit: AutoMovieHumanDigit): AutoMovieHumanoidBone[] =>
    AutoMovieEngineKinematics.humanoidDigitBones(digit),
  );
  return bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
      prepareHumanJointTrack({
        from: keys[0]!.time,
        to: keys[keys.length - 1]!.time,
        bone,
        blend: "replace",
        angles: keys.map(
          (
            key: IDigitKey,
            i: number,
          ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const joint: IAutoMovieJointPose | undefined = fitted[
              i
            ]!.joints.find((j: IAutoMovieJointPose): boolean => j.bone === bone);
            return {
              type: "stop",
              time: key.time,
              value: {
                x: joint?.flexion ?? 0,
                y: joint?.abduction ?? 0,
                z: joint?.twist ?? 0,
              },
            };
          },
        ),
      }),
  );
}

/*
 * The digit goals at one key's second.
 */
interface IDigitKey {
  time: number;
  digits: NonNullable<IAutoMovieMotionHumanPosture["digits"]>;
}

/*
 * A press's stop: its second and the keys' depth there, 0 up and 1 down.
 */
interface IPressStop {
  time: number;
  depth: number;
}

/*
 * One hand's press (`press`, `chord`): every key's digit on its key's point
 * lowered by its travel times the depth, which runs 0 at `from`, 1 at `at`,
 * held to the lift and 0 again by `to`, minimum-jerk between (Flash and Hogan
 * 1985); with `drive`, the first key's prop articulation driven on the same
 * depth. `axis` names the keys' field in a travel refusal (`keys[i].travel`;
 * `travel` for one press).
 *
 * The digits are fitted once at each stop by the digit fit
 * (`HumanDigitFit.fitted`) on the entry pose: each key's point and normal,
 * read at the stop, are carried from the hand's frame there (the arm's limb
 * track beneath, `wristAt`) into the entry hand's, since a digit's angles
 * depend only on its goal in its own hand's frame. Each digit bone holds the
 * fitted angles as a joint track keyed at the stops.
 */
function pressing<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanHand.IChord<Instant>,
    "phases" | "side" | "from" | "at" | "until" | "to"
  >,
  keys: readonly IAutoMovieMotionHumanHand.IChordKey[],
  axis: string,
  drive: string | undefined,
  command: string,
): IAutoMovieMotionHumanPreparedPart {
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  const starts: number = props.phases.at(props.from);
  const down: number = props.phases.at(props.at);
  if (!(down > starts))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: String(props.at),
      reason: `the press is fully down at ${down.toFixed(3)} s, not after it starts down at ${starts.toFixed(3)} s`,
      fix: "name an instant for `at` after `from`",
    });
  keys.forEach((key: IAutoMovieMotionHumanHand.IChordKey, i: number): void => {
    if (!(key.travel > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: axis === "" ? "travel" : `${axis}[${i}].travel`,
        value: key.travel,
        reason: "a press moves the tip down by a positive travel",
        fix: "give the key's travel in metres, positive",
      });
  });
  const lifts: number = Math.min(
    props.phases.duration,
    props.until === undefined
      ? down + defaulted(context, "press.hold", uses)
      : props.phases.at(props.until),
  );
  const up: number = Math.min(
    props.phases.duration,
    props.to === undefined
      ? lifts + (down - starts)
      : props.phases.at(props.to),
  );
  const stops: IPressStop[] = [
    { time: starts, depth: 0 },
    { time: down, depth: 1 },
    { time: lifts, depth: 1 },
    { time: up, depth: 0 },
  ].filter(
    (stop: IPressStop, i: number, all: IPressStop[]): boolean =>
      i === 0 || stop.time > all[i - 1]!.time,
  );
  const hand: AutoMovieHumanoidBone = `${props.side}Hand`;
  const entry: IAutoMovieResolvedBone = humanFrameScope
    .posed(
      context.body,
      context.entry.posture,
      new Set<AutoMovieHumanoidBone>([hand]),
    )
    .get(hand)!;
  const rest: IAutoMovieRigidTransform = {
    position: entry.worldPosition,
    rotation: entry.worldRotation,
  };
  return prepareHumanPart({
    tracks: digitTracks(
      context,
      stops.map((stop: IPressStop): IDigitKey => {
        const wrist: IAutoMovieMotionHumanHand.IWrist = wristAt(
          context,
          props.side,
          stop.time,
        );
        const held: IAutoMovieRigidTransform = {
          position: wrist.point,
          rotation: wrist.rotation,
        };
        const digits: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
        for (const key of keys) {
          const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
            context,
            { target: key.target, seconds: stop.time },
          );
          const normal: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
              x: 0,
              y: 1,
              z: 0,
            });
          const [name, surface] = DIGIT_SURFACES[key.digit];
          digits[`${props.side}${name}`] = {
            point: AutoMovieEngineRigidTransform.point(
              rest,
              AutoMovieEngineRigidTransform.localPoint(
                held,
                AutoMovieEngineVector3.addScaled(
                  frame.position,
                  normal,
                  -key.travel * stop.depth,
                ),
              ),
            ),
            normal: AutoMovieEngineRigidTransform.direction(
              rest,
              AutoMovieEngineRigidTransform.localDirection(held, normal),
            ),
            surface,
            contact: true,
          };
        }
        return { time: stop.time, digits };
      }),
      command,
    ),
    drives:
      drive === undefined
        ? []
        : [pressDrive(context, keys[0]!.target, drive, stops)],
    events: [
      { name: "pressed", share: down / props.phases.duration },
      { name: "lifted", share: lifts / props.phases.duration },
    ],
    defaults: uses,
  });
}

/*
 * A digit surface the rig can reach with, straight in a kept hand rotation:
 * its length from its first joint, its unit direction and its place from the
 * wrist; none for a digit the rig lacks.
 */
function straightDigit(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rotation: IAutoMovieQuaternion,
  surface: IAutoMovieMotionHumanHand.DigitSurface,
): IStraightDigit | undefined {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const wrist: IAutoMovieVector3 | undefined = body.rest.get(hand);
  if (wrist === undefined || !body.topology.reachableBones.has(hand))
    return undefined;
  const first: ISurfaceJoint | undefined = FIRST_JOINTS.find(
    ([named]: ISurfaceJoint): boolean => named === surface,
  );
  const joint: AutoMovieHumanoidBone = `${side}${first![1]}`;
  const knuckle: IAutoMovieVector3 | undefined = body.rest.get(joint);
  if (knuckle === undefined || !body.topology.reachableBones.has(joint))
    return undefined;
  const offset: IAutoMovieVector3 = HumanHand.offset(
    body,
    side,
    surface,
    "flat",
  ).point;
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    offset,
    AutoMovieEngineVector3.subtract(knuckle, wrist),
  );
  return {
    length: AutoMovieEngineVector3.length(span),
    along: AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(rotation, span),
    ),
    surface: AutoMovieEngineQuaternion.rotateVector(rotation, offset),
  };
}

/* A straight digit in the hand's kept world rotation. */
interface IStraightDigit {
  /* From its first joint to its surface, metres. */
  length: number;

  /* Its unit direction. */
  along: IAutoMovieVector3;

  /* From the wrist to its surface, metres. */
  surface: IAutoMovieVector3;
}

/* A digit surface and the joint its straight span starts at. */
type ISurfaceJoint = readonly [
  IAutoMovieMotionHumanHand.DigitSurface,
  (
    | "ThumbMetacarpal"
    | "IndexProximal"
    | "MiddleProximal"
    | "RingProximal"
    | "LittleProximal"
  ),
];

const FIRST_JOINTS: readonly ISurfaceJoint[] = [
  ["thumbTip", "ThumbMetacarpal"],
  ["thumbPad", "ThumbMetacarpal"],
  ["indexTip", "IndexProximal"],
  ["indexPad", "IndexProximal"],
  ["middleTip", "MiddleProximal"],
  ["middlePad", "MiddleProximal"],
  ["ringTip", "RingProximal"],
  ["ringPad", "RingProximal"],
  ["littleTip", "LittleProximal"],
  ["littlePad", "LittleProximal"],
];

/* One digit's angles in a hand shape. */
function digitAngles(
  side: AutoMovieHumanSide,
  goal: AutoMovieHumanDigit,
  shape: IAutoMovieMotionHumanHand.Shape,
): IAutoMovieMotionHumanPosture["joints"] {
  return Object.fromEntries(
    Object.entries(HumanHand.shape(side, shape)).filter(
      ([bone]: [string, readonly [number, number, number]]): boolean =>
        bone.startsWith(goal),
    ),
  );
}

/* A digit in one hand shape and its tip's height above the key plane. */
interface IClearance {
  joints: IAutoMovieMotionHumanPosture["joints"];

  /* Its tip in the hand's frame, metres. */
  tip: IAutoMovieVector3;

  /* Metres above the key plane. */
  height: number;
}

/* The fingers a press shapes, by their surfaces' prefix. */
const PRESS_FINGERS: readonly ("thumb" | "index" | "middle" | "ring" | "little")[] =
  ["thumb", "index", "middle", "ring", "little"];

/* Each finger's digit name. */
const PRESS_DIGITS: Readonly<
  Record<
    "thumb" | "index" | "middle" | "ring" | "little",
    "Thumb" | "Index" | "Middle" | "Ring" | "Little"
  >
> = {
  thumb: "Thumb",
  index: "Index",
  middle: "Middle",
  ring: "Ring",
  little: "Little",
};

/* The shapes a digit that does not press takes, in order of preference. */
const PRESS_SHAPES: readonly IAutoMovieMotionHumanHand.Shape[] = [
  "relaxed",
  "flat",
  "fist",
];

/* Each digit surface's digit and which of its surfaces it is. */
const DIGIT_SURFACES: Readonly<
  Record<
    IAutoMovieMotionHumanHand.DigitSurface,
    readonly [IAutoMovieMotionHumanGrip.Digit, "tip" | "pad"]
  >
> = {
  thumbTip: ["Thumb", "tip"],
  thumbPad: ["Thumb", "pad"],
  indexTip: ["Index", "tip"],
  indexPad: ["Index", "pad"],
  middleTip: ["Middle", "tip"],
  middlePad: ["Middle", "pad"],
  ringTip: ["Ring", "tip"],
  ringPad: ["Ring", "pad"],
  littleTip: ["Little", "tip"],
  littlePad: ["Little", "pad"],
};
