import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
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
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionInfluence,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanTypingPassage } from "../compose/internal/HumanTypingPassage";
import { motionHumanHeld } from "../compose/internal/motionHumanHeld";
import { prepareCloseHumanGrip } from "../compose/internal/prepareCloseHumanGrip";
import { typeTextTiming } from "../compose/internal/typeTextTiming";
import { prepareHumanCurve } from "../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { retimeHumanPart } from "../internal/prepared-motion-travel/retimeHumanPart";
import { prepareHeldDigits } from "../internal/held-prop/prepareHeldDigits";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanFingering } from "../posture/internal/HumanFingering";
import { HumanHand } from "../posture/internal/HumanHand";
import { HumanHandShape } from "../internal/hand-kinematics/presets/HumanHandShape";
import type { IHumanColliderPlacementPlaced } from "../internal/collider-placement/IHumanColliderPlacementPlaced";
import type { IHumanTypingFinger } from "../internal/device-touch/IHumanTypingFinger";
import { humanTypingFinger } from "../internal/device-touch/humanTypingFinger";
import { prepareFitHumanDigits } from "../internal/body-kinematics/prepareFitHumanDigits";
import { prepareHumanColliderPlacement } from "../internal/collider-placement/prepareHumanColliderPlacement";
import { prepareSolveHumanHandDirection } from "../internal/hand-kinematics/prepareSolveHumanHandDirection";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import type { IHumanLimbBeneath } from "../internal/reach-placement/IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "../internal/reach-placement/IHumanLimbBeneathGoal";
import { fingerSites } from "../internal/hand-kinematics/fingerSites";
import * as humanFrameScope from "../internal/reference-frames/humanFrameScope";
import { humanInfluenceKeys } from "../internal/motion-influence/humanInfluenceKeys";
import { measureHumanHandVoice } from "./internal/measureHumanHandVoice";
import { prepareHumanBeneath } from "../internal/reference-frames/prepareHumanBeneath";
import { prepareHumanHandFasten } from "./internal/prepareHumanHandFasten";
import { prepareHumanHandSequence } from "./internal/prepareHumanHandSequence";
import { prepareHumanHandVoice } from "./internal/prepareHumanHandVoice";
import { prepareHumanLimbBeneath } from "../internal/reach-placement/prepareHumanLimbBeneath";
import { prepareHumanSeparatingZip } from "./internal/prepareHumanSeparatingZip";
import { prepareInstrumentDigitFits } from "./internal/prepareInstrumentDigitFits";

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
  const { rate: jerk } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const rate: number = jerk(0.5) / 900;
  const earliest: number = approach.start + openingTravel * rate;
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
      approach.start + approach.peakRatio * (closed - approach.start),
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
   * Prepare blending two sets of joint angles linearly, axis by axis.
   *
   * Use it to key a hand between two shapes or two digit postures, such as a
   * hand half open from a fist to a flat palm; a bone one set leaves out reads
   * as 0° there. The blend is `from + (to - from) * ratio` on every axis of
   * every bone either set names, with no clamp and no time profile: read it at
   * a key's ratio and let the key curve carry it between keys. For a joint
   * with several rotation axes moving far, blend its rotation instead. No
   * refusal; skill and seed change nothing here.
   *
   * Modeled on Unity `HumanPose` muscle blending, linear per axis.
   *
   * @param from The first set, clinical degrees by bone.
   * @param to The second set, clinical degrees by bone.
   * @returns The reader, of the ratio of the way, 0 at `from` and 1 at `to`:
   *   the blend, a fresh record.
   */
  export function prepareBlend(
    from: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
    to: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
  ): (ratio: number) => IAutoMovieMotionHumanPosture["joints"] {
    const bones: readonly {
      bone: AutoMovieHumanoidBone;
      from: DigitAngles;
      to: DigitAngles;
    }[] = [
      ...(Object.keys(from) as AutoMovieHumanoidBone[]),
      ...(Object.keys(to) as AutoMovieHumanoidBone[]).filter(
        (named: AutoMovieHumanoidBone): boolean => from[named] === undefined,
      ),
    ].map((bone: AutoMovieHumanoidBone) => ({
      bone,
      from: from[bone] ?? [0, 0, 0],
      to: to[bone] ?? [0, 0, 0],
    }));
    return (ratio: number): IAutoMovieMotionHumanPosture["joints"] => {
      const out: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const { bone, from: a, to: b } of bones)
        out[bone] = [
          a[0] + (b[0] - a[0]) * ratio,
          a[1] + (b[1] - a[1]) * ratio,
          a[2] + (b[2] - a[2]) * ratio,
        ];
      return out;
    };
  }

  /**
   * Type text on a keyboard prop with the index fingertips.
   *
   * Supply US QWERTY letters and spaces. Letter case does not change the key.
   * By default each key goes to the index finger on its side, with the right
   * index on the space bar. Name one hand to have it press every key.
   *
   * The prop needs `homeRow` and `keys` affordances. Set it near elbow height,
   * within reach, with the typist on its +Z side. Its frame is read at `start`.
   *
   * Allow the full duration from `measureType` after the named start,
   * including any pause. Events `press1` through `pressN` mark each key's
   * full 4 mm depression. By default the selected arm and digit joints
   * override the base from the named start through the measured passage.
   * Use `placement: "base"` to carry its supports with the typing passage.
   *
   * Modeled on Drake `KinematicTrajectoryOptimization::AddPathPositionConstraint`
   * (`planning/trajectory_optimization/kinematic_trajectory_optimization.h` at
   * a09e1934c7efe9350ce61edb978375f6c9386862), keyed per stroke.
   *
   * @param context The occurrence's context.
   * @param props The keyboard, text, clock and optional hand, pause and placement.
   * @returns The prepared part on the action clock.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `keyboard` for
   *   missing key sites, a narrow field or an obstructing cover. `reach` on
   *   `keyboard` when its home row is out of reach or too high or low.
   *   `parameter` on `text` for empty text or a character with no key, on
   *   `pauseAfter.key` or `pauseAfter.seconds` for an invalid pause, or on
   *   `typing.end` when the passage exceeds the phases.
   */
  export function type<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IType<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const prepared: IAutoMovieMotionHumanHand.IPreparedTyping = prepareTyping(
      { ...context, offset: context.offset + start },
      { ...props, placement: props.placement ?? "overlay" },
    );
    AutoMovieMotionHumanRefusal.Bound.within(
      "typing.end",
      start + prepared.end,
      start,
      props.phases.end,
      "s",
    );
    return retimeHumanPart(prepared.part, {
      offset: start,
      scale: 1,
      sourceEnd: prepared.end,
      targetEnd: props.phases.end,
    });
  }

  /**
   * Prepare a keyboard passage once for a caller that uses its natural length.
   *
   * Resolves the keyboard and the characters before fitting the selected hands.
   * The returned part carries the typing clock's events and variation draw.
   * It retains planted feet or the seat unless `placement: "overlay"` is set.
   *
   * @param context The body, entry posture, keyboard reader and draws.
   * @param props The keyboard and text, including an optional pause and hand.
   * @returns The passage's duration and prepared part.
   */
  export function prepareTyping(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IPrepareTyping,
  ): IAutoMovieMotionHumanHand.IPreparedTyping {
    return HumanTypingPassage.prepare(context, props);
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
   * An omitted digit keeps its last angles. Contacts fit the digit's point and
   * opposing normal at the key. A hold keeps those angles through the next key
   * in a stationary wrist and target frame, or on a frame carried by the same
   * hand. Use `hold: false` for a touch that immediately releases. A `stop`
   * zeros the key's tangent. Preparation checks cross-digit clearance over
   * the resulting curves.
   *
   * Result: the hand's digit channels over the keys, a contact window per held
   * contact, and each key's `event`. It reports the default `contact.touch`.
   *
   * Skill and seed change nothing: the keys are exact.
   *
   * Fits multiple digit goals at authored keys as in ElKoura and Singh,
   * "Handrix: Animating the Human Hand" (2003), section 5.2.1. The engine's
   * prepared key curves sample the fitted joint angles.
   *
   * @param context The occurrence's context.
   * @param props The hand, its keys, and what it holds meanwhile.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for unordered keys,
   *   duplicate digits, or unsupported contact freedom. `reach` when a digit
   *   cannot meet a target, keep a hold or clear another digit over the span.
   *   `affordance` when the named prop is absent from that hand's entry hold.
   * @see https://www.dgp.toronto.edu/papers/gelkoura_SCA2003.pdf
   */
  export function sequence<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.ISequence<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanHandSequence(context, props);
  }

  /**
   * Pass a button through its opening or draw a zip by its pull.
   *
   * Use it for both the closing and the opening of a garment's fastener. Use
   * `AutoMovieMotionHumanGrip.drive` for a handle, and `sequence` for knots and
   * laces.
   *
   * Use a fixed rigid prop with an independent slider. A zip's two sites must
   * ride that slider, with +Y pointing outward along the line between them.
   * Zips use the lower stop to close and the upper stop to open. Supply
   * `fastener.travel` to set an absolute endpoint in metres.
   *
   * For a button, bind its outward working face and spherical collider to the
   * slider. Its stationary circular aperture's +Y points toward the hand.
   * The upper stop places the sphere on the +Y side and the lower stop on
   * the other side. The sphere's projection must fit the aperture along the
   * stroke within the film's rigid penetration tolerance.
   *
   * An already edge-on flat button uses `fastener.opposite`. Name the two
   * broad face centres on a slider-owned box, with local Y the thinnest axis.
   * Both faces ride that slider and name the same box as `materialPart`.
   * Use a stationary `aperture` on the placket's material, with +Z toward
   * the hand. The box's full projected stroke must fit its width and height
   * within the rigid tolerance. The stops put the whole box on opposite sides.
   *
   * For a turning flat button, `fastener.turn` names the hinge carrying both
   * faces and the box. The hinge rides the slider. The displayed hinge angle
   * and slider travel advance together to their specified stops. Preparation
   * certifies aperture clearance over the continuous rigid stroke.
   *
   * The thumb and index close at `time` and follow the slider through
   * `holdEnd`. If supplied, `steady` gives the other hand a stationary site
   * to brace. Supplying `end` releases both hands at `holdEnd` and returns
   * them by `end`. Omitting it holds the final contacts through the phases.
   *
   * The part includes the drives, hand tracks and contact windows, `pinched`
   * and `fastened` events, and the `contact.touch` and `reach.margin` defaults.
   * Skill and seed do not vary the pinch or slider trajectory.
   *
   * @param context The occurrence's context.
   * @param props The hand, the fastener, its direction and the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `fastener.button`,
   *   `fastener.opening`, `fastener.pull`, `fastener.articulation` or `steady`
   *   for incompatible geometry or facing. `reach` on `fastener` when the
   *   hand cannot make the pinch or reach the stroke. `parameter` on `at`
   *   for unordered instants, `fastener.travel` for travel past a stop, or
   *   `fastener.turn` for angles past the hinge's stops.
   * @see https://moveit.picknik.ai/main/api/html/cartesian__interpolator_8cpp_source.html
   */
  export function fasten<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IFasten<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanHandFasten(context, props);
  }

  /**
   * Work a straight one-way separating zipper on a fixed rigid fixture.
   *
   * The pin and pull lanes each have their own slider and opposed pinch faces.
   * Closing seats the pin in the circular guide before the other hand draws
   * the pull. Opening returns the pull to its dock before withdrawing the pin.
   * Both hands keep their fitted pinch through the end of the action.
   *
   * @param context The occurrence with both hands free and the fixture placed.
   * @param props The two sliders, the retainer guide and the ordered clock.
   * @returns Two persistent slider drives and their displayed pinch contacts.
   * @throws {AutoMovieMotionHumanRefusal} For unordered times, occupied hands,
   *   incompatible guide or slider geometry, invalid entry state or unreachable pinches.
   * @see https://www.ykkkorea.com/eng/support/caution/3cf
   */
  export function separatingZip<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.ISeparatingZip<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanSeparatingZip(context, props);
  }

  /**
   * Play a score on independently supported keys or strings.
   *
   * Add passage seconds to `time`, with approach room after `start`. A key's
   * `keyTiming` sets first touch at rest and return to rest. It bottoms at the
   * note's onset and begins to rise at onset plus duration. `fretTiming` can
   * select a string, stop it before onset and give an exact sounding second.
   * Named fret bars set the stopping points. Other fingerboards use equal
   * temperament along the declared string axis. Open strings need no stopping
   * digit. Use `sound: "none"` when a separate part sounds the fretted notes.
   *
   * A fretted pluck uses the opposite hand. A strum uses its index, starting
   * on the beat and following the string declaration order by default. An
   * explicitly timed strum needs a crossing for every sounding string, in one
   * direction. A `strums` entry names the shared note onset and sets the hover
   * keys strictly before its first crossing and after its last crossing. An
   * envelope fits inside the hands' movement window and leaves its sounding
   * finger time to move between strums.
   *
   * Returns arm and digit tracks, digit contact windows, drives for keys with
   * travel affordances, and `note1` through `noteN` at the score onsets or the
   * authored sounding seconds. Explicit keys emit `keyAttackN`, `keyDownN`,
   * `keyReleaseN` and `keyUpN`. Earlier fretting emits `fretN`. Explicit strum
   * envelopes emit `strumStartN` and `strumEndN` in envelope input order. The
   * wrist stays over the instrument unless `end` brings it back.
   * Skill and seed leave the score clock and assignments exact.
   *
   * @see https://www.dgp.toronto.edu/papers/gelkoura_SCA2003.pdf
   * @see https://doi.org/10.3389/fcomp.2019.00008
   *
   * @param context The occurrence's context.
   * @param props The instrument, its notes, the hands and the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} The same input refusals as
   *   `measureVoice`, plus `parameter` when a stroke has no interval or exceeds
   *   the phases, `affordance` for an instrument held by its player and `reach`
   *   for a missed contact or an uncertified cross-digit clearance.
   */
  export function voice<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IVoice<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanHandVoice(context, props);
  }

  /**
   * Read how notes are played without playing them: each note's hand, digit and
   * site, its fret on a fingerboard, and the passage's seconds.
   *
   * Supply MIDI notes in onset order. The stock upright uses `key1` to
   * `key88` for MIDI 21 to 108. Other keys use `key<MIDI>` and open strings
   * use `string<MIDI>`. Fretted strings supply their sites, open pitches and
   * affordance lengths. Named hands, digits and strings constrain assignment.
   * Occupancy begins at the authored attack or stop if supplied, and reserves
   * a key through its return. Concurrent contacts use distinct sites and
   * digits. Leave time for a released digit to move before reuse. Frets minimize the
   * simultaneous fret spans before transition cost. Keys use the practical
   * spans from Parncutt et al. (1997), Appendix. Of equal scores prefer the
   * hands closer to their sites at entry.
   * Duration runs from the first onset to the last release or key return.
   * The end reads that boundary from the score's origin, including any
   * initial rest. Leave room around it for the approach and recovery.
   * `voice` also checks placed contacts and strum envelopes.
   *
   * @see https://www.ece.uvic.ca/~peterd/papers/PDL_paperICMC2004_ver9.PDF
   *
   * @param context The occurrence's context.
   * @param props The instrument, its notes and the hands that play.
   * @returns The voicing, or why there is none. `affordance` (axis
   *   `instrument.prop`) for a missing key or string site. `parameter` (axis
   *   `notes[i].pitch`) for a pitch the instrument lacks. `reach` (axis
   *   `notes[i]`) when no simultaneous assignment survives.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The hand and site are reported in score order.
   * @evidence contracts/development/implementation.md#principled-implementation The assignments follow the declared notes, sites and occupancy.
   * @evidence contracts/development/implementation.md#efficient-algorithms The measurement collects the release boundary along with the voicing.
   */
  export function measureVoice(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IMeasureVoice,
  ):
    | IAutoMovieMotionHumanHandVoiced
    | IAutoMovieMotionHumanMeasureFailure {
    try {
      return measureHumanHandVoice.measure(context, props).result;
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      const { kind, axis, value, feasible, reason, fix } = error;
      return { success: false, kind, axis, value, feasible, reason, fix };
    }
  }

  /**
   * Read how long typing a text takes for this performer: each keystroke's
   * second since the typing starts, from the performer's skill.
   *
   * The first key is pressed 0.3 s after the start (provisional), and each
   * next after the interval between keystrokes of everyday typists, 60 / (34 *
   * 5) s for a novice to 60 / (79 * 5) s for an elite (Feit, Weir and Oulasvirta
   * 2016, How We Type, figure 3), scattered per key by the performer's seeded
   * draws, so the same seed gives the same times. An authored pause extends
   * the interval after its selected key.
   *
   * Modeled on Unity `AnimationCurve` keys at the keystroke times.
   *
   * @param context The occurrence's context.
   * @param props The text and optional pause.
   * @returns The keystroke times and the whole length.
   * @throws {AutoMovieMotionHumanRefusal} When the pause has an invalid key or length.
   */
  export function measureType(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IMeasureType,
  ): IAutoMovieMotionHumanHand.ITypeMeasure {
    const timing: ReturnType<typeof typeTextTiming> = typeTextTiming(
      { ...context, params: { keyboard: "", ...props } },
      [...props.text].length,
    );
    return { times: timing.times, duration: timing.duration };
  }

  /**
   * Holds the fingers in a named shape (a fist, a flat palm, a point) over a
   * window, blended in and out.
   *
   * Use it for a hand whose fingers take a posture of their own, touching
   * nothing: a gesture, a ready hand before a grasp, a fist. For digits closed
   * on a prop or a body, use `close`, which solves the angles against the
   * site's solids.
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
    const start: number = props.phases.time(props.start);
    const end: number =
      props.end === undefined ? props.phases.end : props.phases.time(props.end);
    const influence: IAutoMovieMotionInfluence =
      props.end === undefined
        ? {
            start: start,
            end: end,
            rise: RAMP * (end - start),
            fall: 0,
            peak: 1,
          }
        : props.phases.influence({ start: props.start, end: props.end });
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
            ...humanInfluenceKeys(influence),
            bone,
            blend: "replace",
            angles: [
              {
                type: "stop",
                time: start,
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
   * Closes the hand's digits on a site at an instant, holds them, and opens
   * them again: on a prop, on another performer, or on the performer's own
   * body.
   *
   * Use it in a law whose hand another part already brings to the site (a grip,
   * a reach): the hand arrives, the digits close on the solids there, hold
   * through the carry, the hold or the use, and open at a release (a handle, a
   * partner's wrist in a handshake, one's own forearm). For a posture
   * touching nothing, use `shape`.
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
   *   each closing its own digits: `power`, `lateral` and `two-hand` the four
   *   fingers then the thumb, `hook` the four fingers, `precision` the thumb,
   *   the index and the middle finger); a prop site's affordance's own grip
   *   when absent, else `power`.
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
   * The closed angles are solved once. For an own-body site, the wrist and
   * colliders are read from the same posed skeleton at closure, with the parts
   * supplied by `AutoMovieMotionHumanAuthoring.over` applied to the entry.
   * For an external site, the wrist uses the arm's goal beneath at closure
   * or the entry wrist when absent. Each phalanx curls until it first touches
   * the solids, starting from its entry angles.
   *
   * The digits blend from the posture beneath to the closed angles and back,
   * joint by joint, by a minimum-jerk weight. An aperture takes over the
   * digits from its start until the opening begins.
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
    const closure: IAutoMovieMotionHumanDefault.INumbered = defaulted(
      context,
      "grip.closure",
    );
    const opening: IAutoMovieMotionHumanDefault.INumbered = defaulted(
      context,
      "grip.open",
    );
    const closed: number = props.phases.time(props.start);
    const opened: number =
      props.end === undefined ? props.phases.end : props.phases.time(props.end);
    const start: number = Math.max(0, closed - closure.value);
    // A declared aperture opens the hand from its instant to its shape before
    // the closure, the path a grip's own approach takes.
    if (approach === undefined && props.open !== undefined) {
      const opensAt: number = props.phases.time(props.open.start);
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
    const preshape: IAutoMovieMotionHumanDefault.INumbered | undefined =
      approach === undefined && props.open !== undefined
        ? defaulted(context, "grip.preshapePeak")
        : undefined;
    const aperture: IAutoMovieMotionHumanHand.IAperture | undefined =
      approach ??
      (props.open === undefined
        ? undefined
        : {
            start: props.phases.time(props.open.start),
            peakRatio: preshape!.value,
            joints: HumanHandShape(props.side, props.open.shape ?? "flat"),
          });
    const end: number =
      props.end === undefined
        ? props.phases.end
        : Math.min(props.phases.end, opened + opening.value);
    const solids: ISolids = prepareSolidsAt(
      context,
      props.target,
      props.side,
    )(closed);
    const entry: IAutoMovieMotionHumanPosture["joints"] =
      context.entry.posture.joints;
    const bones: readonly AutoMovieHumanoidBone[] = digitBones(props.side);
    const entered: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const bone of bones)
      if (entry[bone] !== undefined) entered[bone] = entry[bone]!;
    context.work?.({
      kind: "fit",
      operation: "closeHumanGrip",
      command: "AutoMovieMotionHumanHand.close",
    });
    const solved: IAutoMovieMotionHumanPosture["joints"] =
      prepareCloseHumanGrip(
        context.body,
        props.side,
        props.grip ?? solids.grip,
      )(
        solids.wrist ?? prepareWristAt(context, props.side)(closed),
        solids.colliders,
        entered,
      ).joints;
    const target: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const bone of bones)
      if (solved[bone] !== undefined) target[bone] = solved[bone]!;
    const peak: number | undefined =
      aperture === undefined
        ? undefined
        : aperturePeak(aperture, entry, target, closed, closure.value);
    return prepareHumanPart({
      tracks: (Object.keys(target) as AutoMovieHumanoidBone[]).map(
        (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => {
          const held: DigitAngles = target[bone]!;
          const keys: AutoMovieEngineMotionKeyCurve.IVectorKey[] =
            aperture === undefined || peak === undefined
              ? [{ type: "stop", time: start, value: vector(held) }]
              : [
                  {
                    type: "stop",
                    time: aperture.start,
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
                  ...(end > closed
                    ? [
                        {
                          type: "stop" as const,
                          time: end,
                          value: vector(held),
                        },
                      ]
                    : []),
                ];
          return prepareHumanJointTrack({
            ...humanInfluenceKeys(
              aperture === undefined
                ? {
                    start: start,
                    end: end,
                    rise: closed - start,
                    fall: end - Math.min(opened, end),
                    peak: 1,
                  }
                : {
                    start: aperture.start,
                    end: end,
                    rise: 0,
                    fall: end - Math.min(opened, end),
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
        { name: "gripClosed", time: closed },
        ...(props.end === undefined
          ? []
          : [{ name: "gripOpen", time: opened }]),
      ],
      defaults: [
        closure.use,
        opening.use,
        ...(preshape === undefined ? [] : [preshape.use]),
      ],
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
    const fingers: IAutoMovieVector3 = prepareSolveHumanHandDirection(
      props.side,
      props.facing.fingers,
    )(0);
    const palm: IAutoMovieVector3 = prepareSolveHumanHandDirection(
      props.side,
      props.facing.palm,
    )(0);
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
    return HumanHand.prepareRotation(props.side)({ fingers, palm });
  }

  /**
   * The rotation one hand keeps while it presses a row of sites: the fingers
   * toward the site from the body's root, laid across the site's normal, and
   * the palm against the normal.
   *
   * Use it before `preparePressWrist`, with the hand's first site, so every press of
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
    return HumanHand.prepareRotation(props.side)({
      fingers:
        AutoMovieEngineVector3.length(along) > 0
          ? along
          : { x: 0, y: 0, z: 1 },
      palm: AutoMovieEngineVector3.scale(props.normal, -1),
    });
  }

  /**
   * Prepares where the wrist stands for a press: the hand turned as given, the pressing
   * digit straight, its surface over the site at the hover height and advanced
   * along the digit by what its swing down to the site's bottom shortens its
   * reach.
   *
   * Use it to place the arm's goal over a key at each press of a run.
   *
   * A straight digit of length r from its first joint, swung down by the hover
   * height and the key's travel d, reaches sqrt(r² − d²) ahead of that joint,
   * not r, so the knuckle advances along the digit by what the chord loses; an
   * oblique digit also drops along its own axis by d times its slope to the
   * site's normal. The straight digits are measured once and a press is one
   * closed form. Skill and seed change nothing.
   *
   * @param body The performer.
   * @param props The hand, the rotation it keeps and the hover height.
   * @returns The reader, of the digit, the site's point and normal and the key's
   *   travel: the wrist's point, world metres.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `digit` for a digit
   *   the rig lacks, with those it has: press with a digit the hand has.
   */
  export function preparePressWrist(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IPressWrist,
  ): (press: IAutoMovieMotionHumanHand.ISitePress) => IAutoMovieVector3 {
    const digits: readonly IStraightDigit[] = straightDigits(
      body,
      props.side,
      props.rotation,
    );
    return pressWristReader(digits, props);
  }

  /**
   * Prepares the hand's shape while one digit presses: that digit straight, as the flat
   * hand holds it, and every other digit in the first of relaxed, flat and
   * curled that clears the pressed plane by the hover height.
   *
   * Use it with `press`, whose digit fit takes the straight digit down. For a
   * shape held over a window, use `shape`.
   *
   * A digit no shape clears takes the shape that clears most, with a goal on
   * the hand that lifts its tip to the hover height. Each digit is measured once
   * in each shape. Skill and seed change nothing. No refusal.
   *
   * @param body The performer.
   * @param props The hand and the hover height.
   * @returns The reader, of the digit, the wrist and the site's point and
   *   normal: the digits' angles and lifting goals.
   */
  export function preparePressShape(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IPressShape,
  ): (
    press: IAutoMovieMotionHumanHand.IShapedPress,
  ) => IAutoMovieMotionHumanHand.IPressShaped {
    const hand: "leftHand" | "rightHand" =
      props.side === "left" ? "leftHand" : "rightHand";
    const flat: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
      props.side,
      "flat",
    );
    const shapes: readonly IPressedShape[] = PRESS_SHAPES.map(
      (shape: IAutoMovieMotionHumanHand.Shape): IPressedShape => ({
        shape,
        joints: HumanHandShape(props.side, shape),
      }),
    );
    const fingers: readonly IPressFinger[] = PRESS_FINGERS.map(
      ({ digit, tip }): IPressFinger => {
        const goal: AutoMovieHumanDigit = `${props.side}${digit}`;
        return {
          digit,
          goal,
          flat: digitAngles(goal, flat),
          shapes: prepareHeld(() =>
            shapes.map(({ shape, joints }) => ({
              joints: digitAngles(goal, joints),
              tip: HumanHand.prepareOffset(body, props.side, tip, shape)().point,
            })),
          ),
        };
      },
    );
    return (
      press: IAutoMovieMotionHumanHand.IShapedPress,
    ): IAutoMovieMotionHumanHand.IPressShaped => {
      const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(press.wrist.rotation),
        press.normal,
      );
      const clearance: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(press.wrist.point, press.point),
        press.normal,
      );
      const pressing: IAutoMovieMotionHumanGrip.Digit = surfaceOf(
        press.digit,
      ).digit;
      const joints: IAutoMovieMotionHumanPosture["joints"] = {};
      const lifted: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
      for (const finger of fingers) {
        if (finger.digit === pressing) {
          Object.assign(joints, finger.flat);
          continue;
        }
        const heights: readonly IClearance[] = finger.shapes().map(
          (shaped): IClearance => ({
            joints: shaped.joints,
            tip: shaped.tip,
            height: clearance + AutoMovieEngineVector3.dot(shaped.tip, up),
          }),
        );
        const clearest: IClearance =
          heights.find(
            (read: IClearance): boolean => read.height >= props.hover,
          ) ??
          heights.reduce(
            (best: IClearance, read: IClearance): IClearance =>
              read.height > best.height ? read : best,
          );
        Object.assign(joints, clearest.joints);
        if (clearest.height < props.hover)
          lifted[finger.goal] = {
            on: hand,
            surface: "tip",
            point: AutoMovieEngineVector3.addScaled(
              clearest.tip,
              up,
              props.hover - clearest.height,
            ),
          };
      }
      return { joints, lifted };
    };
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
    const start: number = phases.time(props.start);
    const driven: number = phases.time(props.time);
    const release: number = phases.time(props.holdEnd);
    const end: number = phases.time(props.end);
    if (!(start < driven && driven <= release && release < end))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "at",
        value: [start, driven, release, end],
        reason: "the joint needs a positive movement and return window",
        fix: "give instants in the order from < at <= until < to",
      });
    const rest: number =
      context.prop(prop).state?.(context.offset)?.[joint.id] ?? 0;
    const declared: number = joint.travel;
    // The joint rests at `from` and `to` and stands at its travel from `at`
    // to `until`, stops all, so it moves minimum-jerk between.
    const stops: { time: number; value: number }[] = [
      { time: start, value: rest },
      { time: driven, value: declared },
      ...(release === driven ? [] : [{ time: release, value: declared }]),
      { time: end, value: rest },
    ];
    // The pad's goal on the hand at each stop: the contact ridden at that
    // stop's travel.
    const digits: (
      t: number,
    ) => Partial<Record<AutoMovieHumanDigit, IAutoMovieHumanDigitGoal>> =
      prepareHeldDigits(
        context,
        held,
        [{ articulation: joint.id, to: declared, by }],
        [
          {
            prop,
            articulation: joint.id,
            start: start / phases.end,
            end: end / phases.end,
            travel: (t: number): number =>
              t === driven || t === release ? declared : rest,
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
   * - `start`, `time`, `holdEnd`, `end`: the common top, bottom, lift and
   *   return instants. Omit `holdEnd` for the default hold and `end` for a
   *   return that takes as long as the descent. Both stop at the phase end.
   *
   * Each digit's surface is asked onto its key's point lowered by its travel
   * times one minimum-jerk depth (Flash and Hogan 1985), facing against the
   * key's +Y, fitted at the four instants as `press` fits its digit.
   *
   * Result: one joint track per bone of every key's digit from `from` to
   * `end`, keyed at the stroke instants; the events `pressed` at `time` and
   * `lifted` when the lift starts; `press.hold` reported when it was read.
   * The digit points must meet `contact.point` at those instants. The joint
   * spans must certify clearance within `contact.touch`. Skill and seed change
   * nothing.
   *
   * @example
   *   // An E minor shape's two fretted strings, held by middle and ring.
   *   AutoMovieMotionHumanHand.chord(context, {
   *     phases,
   *     side: "left",
   *     start: "reach",
   *     time: "stop",
   *     holdEnd: "release",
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
   *   for out-of-order stroke instants. `reach` on `keys[i].target` for a
   *   missed point or on `keys` for overlapping digit colliders or uncertified
   *   clearance between keys.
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
    const digits = props.keys.map((key: IAutoMovieMotionHumanHand.IChordKey) => ({
      digit: `${props.side}${surfaceOf(key.digit).digit}` as AutoMovieHumanDigit,
      surface: key.digit,
    }));
    const used = new Map<AutoMovieHumanDigit, number>();
    for (const [index, { digit, surface }] of digits.entries()) {
      if (used.has(digit))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `keys[${index}].digit`,
            value: surface,
            reason: `an earlier key of the chord uses ${digit} too`,
            fix: "give each key its own digit",
          });
      if (!AutoMovieEngineKinematics.humanoidDigitBones(digit).every(
        (bone: AutoMovieHumanoidBone): boolean => context.body.topology.reachableBones.includes(bone),
      ))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter", axis: `keys[${index}].digit`, value: surface,
          reason: `the rig does not have a complete ${digit}`,
          fix: "use a digit the rig has",
        });
      used.set(digit, index);
    }
    return pressing(
      context,
      props,
      props.keys,
      "keys",
      undefined,
      "AutoMovieMotionHumanHand.chord",
      {
        digits,
        axis: (digit: AutoMovieHumanDigit): string => `keys[${used.get(digit)!}].target`,
      },
    );
  }

  /**
   * Choose the digit for each piano note, keystroke or press on a prop.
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
   *   the action's start. Ties go to the smaller finger at the first differing
   *   contact. Free contacts choose among the hand's available fingertips.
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
   * Result: one assignment per input in order: its hand, its digit
   * (the finger's tip, `thumbTip` to `littleTip`) and, for typing, the finger's
   * home key. Skill and seed change nothing.
   *
   * @param context The occurrence's context.
   * @param props The passage, keystrokes or site contacts.
   * @returns One assignment per input, in order.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `notes[i].pitch` for a
   *   note without a pitch: give every note its MIDI pitch. `parameter` on
   *   `notes`, with the leap's first note, where no two fingers span a leap
   *   within their practical span: split the passage at the leap. `parameter`
   *   on `keystrokes[i].key` for a key that is not one lower-case character of
   *   a US QWERTY key or the space bar: type a shifted character as its
   *   unshifted key. For sites, `parameter` on `digit` if the hand lacks a
   *   fixed digit or has no fingertip for a free contact.
   */
  export function fingering<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IFingering<Instant>,
  ): readonly IAutoMovieMotionHumanHand.IAssignment[] {
    if (props.type === "sites") return fingerContacts(context, props);
    if (props.type === "typing")
      return props.keystrokes.map(
        (
          stroke: IAutoMovieMotionHumanHand.IKeystroke<Instant>,
          note: number,
        ): IAutoMovieMotionHumanHand.IAssignment => {
          const finger: IHumanTypingFinger | undefined = humanTypingFinger(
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
    const pitches: number[] = props.notes.map(
      (note: IAutoMovieMotionHumanHand.INote, i: number): number => {
        if (note.pitch === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `notes[${i}].pitch`,
            value: i,
            reason:
              "a fingering is chosen from the notes' pitches, and this note has none",
            fix: "give every note its MIDI pitch",
          });
        return note.pitch;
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

/** Bind the wrist calculation to the digits present in the turned hand. */
function pressWristReader(
  digits: readonly IStraightDigit[],
  props: Pick<IAutoMovieMotionHumanHand.IPressWrist, "side" | "hover">,
): (press: IAutoMovieMotionHumanHand.ISitePress) => IAutoMovieVector3 {
  return (
    press: IAutoMovieMotionHumanHand.ISitePress,
  ): IAutoMovieVector3 => {
    const digit: IStraightDigit | undefined = digits.find(
      (straight: IStraightDigit): boolean => straight.digit === press.digit,
    );
    if (digit === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "digit",
        value: press.digit,
        feasible: {
          kind: "alternatives",
          values: digits.map(
            (straight: IStraightDigit): string => straight.digit,
          ),
        },
        reason: `the ${props.side} hand has no ${press.digit} to press with`,
        fix: "press with a digit the hand has",
      });
    const drop: number = props.hover + press.travel;
    const slope: number = AutoMovieEngineVector3.dot(digit.along, press.normal);
    const tangentSquared: number =
      drop * drop * Math.max(0, 1 - slope * slope);
    const advance: number =
      digit.length -
      drop * slope -
      Math.sqrt(Math.max(0, digit.length * digit.length - tangentSquared));
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.addScaled(
        AutoMovieEngineVector3.addScaled(
          press.point,
          press.normal,
          props.hover,
        ),
        digit.along,
        advance,
      ),
      digit.surface,
    );
  };
}

/*
 * The digit of each contact, finger by finger and hand by hand, with the hand
 * turned once for its first site.
 */
function fingerContacts(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHandSites,
): readonly IAutoMovieMotionHumanHand.IAssignment[] {
  if (props.contacts.length === 0) return [];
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
      const frame: IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, {
          target: contact.target,
        })(0);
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
  const assigned: IAutoMovieMotionHumanHand.IAssignment[] = [];
  for (const side of SIDES) {
    const hand: readonly IContactPress[] = presses.filter(
      (press: IContactPress): boolean => press.side === side,
    );
    const first: IContactPress | undefined = hand[0];
    if (first === undefined) continue;
    const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanHand.pressFacing(
      {
        side,
        from: context.entry.posture.root,
        point: first.point,
        normal: first.normal,
      },
    );
    const straight: readonly IStraightDigit[] = straightDigits(
      context.body,
      side,
      rotation,
    );
    const free: readonly IAutoMovieMotionHumanHand.DigitSurface[] = TIPS.filter(
      (tip: IAutoMovieMotionHumanHand.DigitSurface): boolean =>
        straight.some(({ digit }: IStraightDigit): boolean => digit === tip),
    );
    if (
      free.length === 0 &&
      hand.some(({ digit }: IContactPress): boolean => digit === undefined)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "digit",
        value: side,
        reason: `the ${side} hand has no fingertip that can press a site`,
        fix: "choose a hand with a fingertip",
      });
    const digits: readonly IAutoMovieMotionHumanHand.DigitSurface[] =
      fingerSites(hand, free, pressWristReader(straight, { side, hover }));
    for (const [i, { note }] of hand.entries())
      assigned[note] = { note, side, digit: digits[i]! };
  }
  return assigned;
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
 * bones; or the acting performer's colliders and wrist on one prepared pose.
 * The own-body solids exclude the closing hand and forearm.
 */
interface ISolids {
  grip: AutoMovieGripKind;
  colliders: IAutoMovieCurlChainUntilContact.ICollider[];
  wrist?: IAutoMovieMotionHumanHand.IWrist;
}

function prepareSolidsAt(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetSite,
  side: AutoMovieHumanSide,
): (t: number) => ISolids {
  const entity: string = target.entity ?? context.subject;
  if (entity === context.subject) {
    const own: readonly AutoMovieHumanoidBone[] = [
      `${side}Hand`,
      `${side}LowerArm`,
      ...digitBones(side),
    ];
    const beneath: (t: number) => IAutoMovieMotionHumanPosture =
      context.beneath?.length
        ? prepareHumanBeneath(context)
        : () => context.entry.posture;
    const pose: ReturnType<typeof humanFrameScope.preparePosed> =
      humanFrameScope.preparePosed(context.body);
    const place: ReturnType<typeof prepareHumanColliderPlacement> =
      prepareHumanColliderPlacement(context.body);
    const index: number = AutoMovieEngineBoneIndex[`${side}Hand`];
    return (t: number): ISolids => {
      const bones: IAutoMovieResolvedBones = pose(beneath(t));
      const wrist: IAutoMovieResolvedBone = bones[index]!;
      return {
        grip: "power",
        colliders: placed(
          place(bones).filter(
            (part: IHumanColliderPlacementPlaced): boolean =>
              !own.includes(part.bone),
          ),
        ),
        wrist: { point: wrist.worldPosition, rotation: wrist.worldRotation },
      };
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
    const grip: AutoMovieGripKind =
      prop.prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === target.site,
      )?.grip ?? "power";
    return (t: number): ISolids => {
      const frame: IAutoMovieRigidTransform = prop.frame(context.offset + t);
      return {
        grip,
        colliders: shapes.map(
          (
            shape: IAutoMoviePhysicalShape,
          ): IAutoMovieCurlChainUntilContact.ICollider => ({ shape, frame }),
        ),
      };
    };
  }
  const performer: IAutoMovieMotionHumanPerformerReader =
    context.performer(entity);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(performer.body);
  const bones: ReturnType<IAutoMovieMotionHumanPerformerReader["prepareBones"]> =
    performer.prepareBones();
  return (t: number): ISolids => ({
    grip: "power",
    colliders: placed(place(bones(context.offset + t))),
  });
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
function prepareWristAt(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (t: number) => IAutoMovieMotionHumanHand.IWrist {
  const entry: () => IAutoMovieMotionHumanHand.IWrist = prepareHeld(
    (): IAutoMovieMotionHumanHand.IWrist => entryHand(context, side),
  );
  const arm: "leftArm" | "rightArm" = side === "left" ? "leftArm" : "rightArm";
  const beneathAt: (t: number) => IHumanLimbBeneath | undefined =
    prepareHumanLimbBeneath(context, arm);
  return (t: number): IAutoMovieMotionHumanHand.IWrist => {
    const beneath: IHumanLimbBeneath | undefined = beneathAt(t);
    if (beneath === undefined) return entry();
    const goal: IHumanLimbBeneathGoal = beneath.goal(t);
    return {
      point: goal.world,
      rotation:
        goal.frame === undefined
          ? goal.rotation
          : AutoMovieEngineQuaternion.multiply(
              goal.frame.rotation,
              goal.rotation,
            ),
    };
  };
}

/* The hand's wrist point and rotation on the entry pose. */
function entryHand(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanHand.IWrist {
  const bone: IAutoMovieResolvedBone = humanFrameScope.preparePosed(
    context.body,
  )(context.entry.posture)[
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand
  ]!;
  return { point: bone.worldPosition, rotation: bone.worldRotation };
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

/* A numeric default's value for this occurrence and its use. */
function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
): IAutoMovieMotionHumanDefault.INumbered {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  // Every key read here holds a number; only the recourse ladder holds a list.
  return {
    value: typeof valued.value === "number" ? valued.value : 0,
    use: valued.use,
  };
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
  const rest: number = reader.state?.(context.offset)?.[articulation] ?? 0;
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
 * (`fitHumanDigits`), so a goal is given in the entry hand's frame,
 * or on a bone (`on`). The tracks run from the first key to the last.
 */
function digitTracks(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IDigitKey[],
  command: string,
  audit?: (key: IDigitKey, pose: IAutoMoviePose) => void,
): IAutoMovieMotionHumanPreparedJoint[] {
  const fit: ReturnType<typeof prepareFitHumanDigits> = prepareFitHumanDigits(
    context.body,
  );
  const fitted: IAutoMoviePose[] = keys.map(
    (key: IDigitKey): IAutoMoviePose => {
      context.work?.({ kind: "fit", operation: "fitHumanDigits", command });
      const pose: IAutoMoviePose = fit(context.entry.pose, key.digits);
      audit?.(key, pose);
      return pose;
    },
  );
  // Each fitted pose's joints by their bones, read once where the fit gives
  // them.
  const jointsOf: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointPose>>[] =
    fitted.map((pose: IAutoMoviePose) => {
      const byBone: Partial<
        Record<AutoMovieHumanoidBone, IAutoMovieJointPose>
      > = {};
      for (const joint of pose.joints)
        if (byBone[joint.bone] === undefined) byBone[joint.bone] = joint;
      return byBone;
    });
  const named: AutoMovieHumanDigit[] = keys.flatMap(
    (key: IDigitKey): AutoMovieHumanDigit[] =>
      Object.keys(key.digits) as AutoMovieHumanDigit[],
  );
  const bones: AutoMovieHumanoidBone[] = named
    .filter(
      (digit: AutoMovieHumanDigit, i: number): boolean =>
        named.indexOf(digit) === i,
    )
    .flatMap((digit: AutoMovieHumanDigit): AutoMovieHumanoidBone[] =>
      AutoMovieEngineKinematics.humanoidDigitBones(digit),
    );
  return bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
      prepareHumanJointTrack({
        start: keys[0]!.time,
        end: keys[keys.length - 1]!.time,
        bone,
        blend: "replace",
        angles: keys.map(
          (
            key: IDigitKey,
            i: number,
          ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const joint: IAutoMovieJointPose | undefined = jointsOf[i]![bone];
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

interface IChordAudit {
  digits: Parameters<typeof prepareInstrumentDigitFits.prepare>[2];
  axis: (digit: AutoMovieHumanDigit) => string;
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
 * (`fitHumanDigits`) on the entry pose: each key's point and normal,
 * read at the stop, are carried from the hand's frame there (the arm's limb
 * track beneath, `wristAt`) into the entry hand's, since a digit's angles
 * depend only on its goal in its own hand's frame. Each digit bone holds the
 * fitted angles as a joint track keyed at the stops.
 */
function pressing<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanHand.IChord<Instant>,
    "phases" | "side" | "start" | "time" | "holdEnd" | "end"
  >,
  keys: readonly IAutoMovieMotionHumanHand.IChordKey[],
  axis: string,
  drive: string | undefined,
  command: string,
  chord?: IChordAudit,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const down: number = props.phases.time(props.time);
  if (!(down > start))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: String(props.time),
      reason: `the press is fully down at ${down.toFixed(3)} s, not after it starts down at ${start.toFixed(3)} s`,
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
  const hold: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.holdEnd === undefined ? defaulted(context, "press.hold") : undefined;
  const lifts: number = Math.min(
    props.phases.end,
    props.holdEnd === undefined
      ? down + hold!.value
      : props.phases.time(props.holdEnd),
  );
  const up: number = Math.min(
    props.phases.end,
    props.end === undefined
      ? lifts + (down - start)
      : props.phases.time(props.end),
  );
  if (chord !== undefined && (lifts < down || up < lifts ||
      (up === lifts && props.end !== undefined && up < props.phases.end)))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: lifts < down ? "holdEnd" : "end",
      value: lifts < down ? lifts : up,
      reason: "the chord's lift and return must follow the downstroke in order",
      fix: "place the lift at or after time and the return after the lift",
    });
  const stops: IPressStop[] = [
    { time: start, depth: 0 },
    { time: down, depth: 1 },
    { time: lifts, depth: 1 },
    { time: up, depth: 0 },
  ].filter(
    (stop: IPressStop, i: number, all: IPressStop[]): boolean =>
      i === 0 || stop.time > all[i - 1]!.time,
  );
  const entry: IAutoMovieMotionHumanHand.IWrist = entryHand(
    context,
    props.side,
  );
  const rest: IAutoMovieRigidTransform = {
    position: entry.point,
    rotation: entry.rotation,
  };
  const placeAt: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(rest);
  const turnAt: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareDirection(rest);
  const wristAt: (t: number) => IAutoMovieMotionHumanHand.IWrist =
    prepareWristAt(context, props.side);
  const pressed: readonly {
    goal: AutoMovieHumanDigit;
    surface: "tip" | "pad";
    travel: number;
    frame: (t: number) => IAutoMovieRigidTransform;
  }[] = keys.map((key: IAutoMovieMotionHumanHand.IChordKey) => {
    const { digit, surface } = surfaceOf(key.digit);
    return {
      goal: `${props.side}${digit}`,
      surface,
      travel: key.travel,
      frame: AutoMovieMotionHumanFrame.prepareAt(context, {
        target: key.target,
      }),
    };
  });
  const audit = chord === undefined
    ? undefined
    : prepareInstrumentDigitFits.prepare(context, props.side, chord.digits);
  const poses: IAutoMoviePose[] = [];
  const tracks: IAutoMovieMotionHumanPreparedJoint[] = digitTracks(
      context,
      stops.map((stop: IPressStop): IDigitKey => {
        const wrist: IAutoMovieMotionHumanHand.IWrist = wristAt(stop.time);
        const held: IAutoMovieRigidTransform = {
          position: wrist.point,
          rotation: wrist.rotation,
        };
        const digits: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
        for (const key of pressed) {
          const frame: IAutoMovieRigidTransform = key.frame(stop.time);
          const normal: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
              x: 0,
              y: 1,
              z: 0,
            });
          digits[key.goal] = {
            point: placeAt(
              AutoMovieEngineRigidTransform.prepareLocalPoint(held)(
                AutoMovieEngineVector3.addScaled(
                  frame.position,
                  normal,
                  -key.travel * stop.depth,
                ),
              ),
            ),
            normal: turnAt(
              AutoMovieEngineRigidTransform.prepareLocalDirection(held)(
                normal,
              ),
            ),
            surface: key.surface,
            contact: true,
          };
        }
        return { time: stop.time, digits };
      }),
      command,
      audit === undefined ? undefined : (key: IDigitKey, pose: IAutoMoviePose): void => {
        audit.verify(pose, key.time, key.digits, chord!.axis);
        poses.push(pose);
      },
    );
  audit?.certify(tracks, poses, start, stops.at(-1)!.time);
  return prepareHumanPart({
    tracks,
    drives:
      drive === undefined
        ? []
        : [pressDrive(context, keys[0]!.target, drive, stops)],
    events: [
      { name: "pressed", time: down },
      { name: "lifted", time: lifts },
    ],
    defaults: [...(hold === undefined ? [] : [hold.use]), ...(audit?.defaults ?? [])],
  });
}

/*
 * The digit surfaces the rig can reach with, straight in a kept hand rotation:
 * each one's length from its first joint, its unit direction and its place
 * from the wrist; a digit the rig lacks is left out.
 */
function straightDigits(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rotation: IAutoMovieQuaternion,
): IStraightDigit[] {
  const hand: AutoMovieHumanoidBone = side === "left"
    ? "leftHand"
    : "rightHand";
  const wrist: IAutoMovieVector3 | undefined =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand
    ];
  if (wrist === undefined || !body.topology.reachableBones.includes(hand))
    return [];
  return FIRST_JOINTS.flatMap(
    ({ digit, left, right }: ISurfaceJoint): IStraightDigit[] => {
      const joint: AutoMovieHumanoidBone = side === "left" ? left : right;
      const knuckle: IAutoMovieVector3 | undefined =
        body.rest[AutoMovieEngineBoneIndex[joint]];
      if (
        knuckle === undefined ||
        !body.topology.reachableBones.includes(joint)
      )
        return [];
      const offset: IAutoMovieVector3 = HumanHand.prepareOffset(
        body,
        side,
        digit,
        "flat",
      )().point;
      const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        offset,
        AutoMovieEngineVector3.subtract(knuckle, wrist),
      );
      return [
        {
          digit,
          length: AutoMovieEngineVector3.length(span),
          along: AutoMovieEngineVector3.normalize(
            AutoMovieEngineQuaternion.rotateVector(rotation, span),
          ),
          surface: AutoMovieEngineQuaternion.rotateVector(rotation, offset),
        },
      ];
    },
  );
}

/* A straight digit in the hand's kept world rotation. */
interface IStraightDigit {
  /* The surface that presses. */
  digit: IAutoMovieMotionHumanHand.DigitSurface;

  /* From its first joint to its surface, metres. */
  length: number;

  /* Its unit direction. */
  along: IAutoMovieVector3;

  /* From the wrist to its surface, metres. */
  surface: IAutoMovieVector3;
}

/* A digit surface and the joint its straight span starts at. */
interface ISurfaceJoint {
  digit: IAutoMovieMotionHumanHand.DigitSurface;
  left: AutoMovieHumanoidBone;
  right: AutoMovieHumanoidBone;
}

const THUMB: Omit<ISurfaceJoint, "digit"> = {
  left: "leftThumbMetacarpal",
  right: "rightThumbMetacarpal",
};
const INDEX: Omit<ISurfaceJoint, "digit"> = {
  left: "leftIndexProximal",
  right: "rightIndexProximal",
};
const MIDDLE: Omit<ISurfaceJoint, "digit"> = {
  left: "leftMiddleProximal",
  right: "rightMiddleProximal",
};
const RING: Omit<ISurfaceJoint, "digit"> = {
  left: "leftRingProximal",
  right: "rightRingProximal",
};
const LITTLE: Omit<ISurfaceJoint, "digit"> = {
  left: "leftLittleProximal",
  right: "rightLittleProximal",
};

const FIRST_JOINTS: readonly ISurfaceJoint[] = [
  { digit: "thumbTip", ...THUMB },
  { digit: "thumbPad", ...THUMB },
  { digit: "indexTip", ...INDEX },
  { digit: "indexPad", ...INDEX },
  { digit: "middleTip", ...MIDDLE },
  { digit: "middlePad", ...MIDDLE },
  { digit: "ringTip", ...RING },
  { digit: "ringPad", ...RING },
  { digit: "littleTip", ...LITTLE },
  { digit: "littlePad", ...LITTLE },
];

/* One digit's angles in a hand shape. */
function digitAngles(
  goal: AutoMovieHumanDigit,
  shown: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanPosture["joints"] {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of Object.keys(shown) as AutoMovieHumanoidBone[])
    if (bone.startsWith(goal)) joints[bone] = shown[bone]!;
  return joints;
}

/* A digit in one hand shape and its tip's height above the key plane. */
interface IClearance {
  joints: IAutoMovieMotionHumanPosture["joints"];

  /* Its tip in the hand's frame, metres. */
  tip: IAutoMovieVector3;

  /* Metres above the key plane. */
  height: number;
}

/* A hand shape and the angles it holds. */
interface IPressedShape {
  shape: IAutoMovieMotionHumanHand.Shape;
  joints: IAutoMovieMotionHumanPosture["joints"];
}

/* A finger a press shapes: its angles flat and its angles and tip in a shape. */
interface IPressFinger {
  digit: IAutoMovieMotionHumanGrip.Digit;
  goal: AutoMovieHumanDigit;
  flat: IAutoMovieMotionHumanPosture["joints"];
  shapes: () => readonly Omit<IClearance, "height">[];
}

/*
 * A value prepared once; what its preparation refuses is refused by each read.
 */
function prepareHeld<Value>(prepare: () => Value): () => Value {
  try {
    const value: Value = prepare();
    return (): Value => value;
  } catch (refusal: unknown) {
    return (): never => {
      throw refusal;
    };
  }
}

/* The fingers a press shapes, each with its tip. */
const PRESS_FINGERS: readonly {
  digit: IAutoMovieMotionHumanGrip.Digit;
  tip: IAutoMovieMotionHumanHand.DigitSurface;
}[] = [
  { digit: "Thumb", tip: "thumbTip" },
  { digit: "Index", tip: "indexTip" },
  { digit: "Middle", tip: "middleTip" },
  { digit: "Ring", tip: "ringTip" },
  { digit: "Little", tip: "littleTip" },
];

/* The shapes a digit that does not press takes, in order of preference. */
const PRESS_SHAPES: readonly IAutoMovieMotionHumanHand.Shape[] = [
  "relaxed",
  "flat",
  "fist",
];

/* A digit surface, its digit and which of the digit's surfaces it is. */
interface IDigitSurface {
  name: IAutoMovieMotionHumanHand.DigitSurface;
  digit: IAutoMovieMotionHumanGrip.Digit;
  surface: "tip" | "pad";
}

const DIGIT_SURFACES: Readonly<
  Record<IAutoMovieMotionHumanHand.DigitSurface, IDigitSurface>
> = {
  thumbTip: { name: "thumbTip", digit: "Thumb", surface: "tip" },
  thumbPad: { name: "thumbPad", digit: "Thumb", surface: "pad" },
  indexTip: { name: "indexTip", digit: "Index", surface: "tip" },
  indexPad: { name: "indexPad", digit: "Index", surface: "pad" },
  middleTip: { name: "middleTip", digit: "Middle", surface: "tip" },
  middlePad: { name: "middlePad", digit: "Middle", surface: "pad" },
  ringTip: { name: "ringTip", digit: "Ring", surface: "tip" },
  ringPad: { name: "ringPad", digit: "Ring", surface: "pad" },
  littleTip: { name: "littleTip", digit: "Little", surface: "tip" },
  littlePad: { name: "littlePad", digit: "Little", surface: "pad" },
};

/* The record of an authored digit surface. */
function surfaceOf(
  name: IAutoMovieMotionHumanHand.DigitSurface,
): IDigitSurface {
  return DIGIT_SURFACES[name];
}
