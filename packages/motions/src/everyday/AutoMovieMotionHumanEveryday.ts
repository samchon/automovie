import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBrace,
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanEffectorBack,
  IAutoMovieMotionHumanEffectorForearm,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeadTilt,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanShiftStandingWeight,
  IAutoMovieMotionHumanSit,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionHumanSwipeTouchscreen,
  IAutoMovieMotionHumanTypeText,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBearing } from "../authoring/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanEntry } from "../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGesture } from "../authoring/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanHand } from "../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanLook } from "../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrace } from "../authoring/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanTrunk } from "../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../authoring/AutoMovieMotionHumanVariation";
import { placeHumanRoot } from "../compose/internal/placeHumanRoot";
import { planHumanAction } from "../compose/prepared/planHumanAction";
import { prepareHumanPlan } from "../compose/prepared/prepareHumanPlan";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { STAND_SECONDS } from "../compose/locomotion/stand";
import { STAND_SETTLE } from "../compose/locomotion/STAND_SETTLE";
import { gesture as gesturing } from "./internal/gesture";
import { kneel as kneeling } from "./internal/kneel";
import { sit as sitting } from "./internal/sit";

/**
 * Everyday action templates for stance, seated posture, gestures and tasks.
 */
export namespace AutoMovieMotionHumanEveryday {
  /** An environmental support and the timing of a standing lean onto it. */
  export interface ILeanOn {
    /** The back for a wall behind the performer or a forearm for a counter or rail. */
    effector:
      | IAutoMovieMotionHumanEffectorBack
      | IAutoMovieMotionHumanEffectorForearm;

    /** The support's contact point and outward normal, defined by the frame's +Y. */
    target: IAutoMovieMotionFrameTarget;

    /** Preferred tilt away from upright, degrees. The support fit may adjust it. */
    angle: number;

    /** Seconds to move from the standing entry onto the support. */
    approach: number;

    /** Seconds to bear on the target. */
    hold: number;

    /** Seconds to leave the support and return to standing. */
    recovery: number;
  }

  /**
   * Leans on a wall, counter or rail before returning to the entry stance.
   *
   * The soles stay on their entry plants. At `contact`, the upper back meets
   * a wall behind the body or the forearm meets a counter or rail ahead. At
   * `release`, the upper body leaves the support. A cut to `stand` opens when
   * recovery ends. The support fit resolves the posture against all active
   * contacts following Bouyarmane and Kheddar's multi-contact stances (2010).
   * The caller supplies the inclination and timing for the staged action.
   *
   * @param context The standing performer, contact frame, tilt and phase lengths.
   * @returns The prepared lean with its bearing window and standing exit.
   * @throws {AutoMovieMotionHumanRefusal} `base` for an entry outside standing
   *   or without both feet planted, `affordance` on `effector.side` when the
   *   bearing arm's hand is occupied, `parameter` on a nonpositive angle or
   *   phase length, or the refusals from {@link AutoMovieMotionHumanBase.support}.
   * @see https://members.loria.fr/kbouyarmane/RSJ_2010.pdf
   */
  export function leanOn(
    context: IAutoMovieMotionHumanActionContext<ILeanOn>,
  ): IAutoMovieMotionHumanPrepared {
    const { effector, target, angle, approach, hold, recovery }: ILeanOn =
      context.params;
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
    if (effector.type === "forearm")
      AutoMovieMotionHumanEntry.free(context, {
        side: effector.side,
        axis: "effector.side",
      });
    AutoMovieMotionHumanRefusal.Bound.above("angle", angle, 0, "degrees");
    const phases: IAutoMovieMotionHumanPhases<LeanOnInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "approach",
            length: AutoMovieMotionHumanRefusal.Bound.above(
              "approach",
              approach,
              0,
              "s",
            ),
            fixed: true,
            event: false,
          },
          {
            name: "contact",
            length: AutoMovieMotionHumanRefusal.Bound.above("hold", hold, 0, "s"),
            fixed: true,
            still: true,
          },
          {
            name: "release",
            length: AutoMovieMotionHumanRefusal.Bound.above(
              "recovery",
              recovery,
              0,
              "s",
            ),
            fixed: true,
          },
        ],
      });
    const { joints, pitch, roll }: IAutoMovieMotionHumanPosture =
      context.entry.posture;
    const stood: IAutoMovieMotionHumanExerciseKey.IKey = {
      joints,
      pitch,
      roll,
      yaw: 0,
      lift: 0,
    };
    const leaned: IAutoMovieMotionHumanExerciseKey.IKey = {
      ...stood,
      pitch: pitch + (effector.type === "back" ? -angle : angle),
    };
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.support(context, {
        phases,
        contacts: [
          leanOnSole(context, "left"),
          leanOnSole(context, "right"),
          { effector, target, start: "contact", end: "release" },
        ],
        keys: [
          { time: "start", posture: stood, stop: true },
          { time: "contact", posture: leaned, stop: true },
          { time: "release", posture: leaned, stop: true },
          { time: "end", posture: stood, stop: true },
        ],
        balance: "static",
        ends: "standing",
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [],
      decisive: "contact",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "stand",
            window: { start: 1, end: 1 },
            keep: ["stanceFoot"],
            blend: "deliberate",
          },
        ],
      }),
    });
  }

  /**
   * Set a lowered, staggered stance with the palms raised toward an expected force.
   *
   * The rear foot lands at `set`, 0.5 seconds after the start, and the stance
   * holds for the remainder of the action. The force comes from `target` or
   * from straight ahead.
   *
   * @param context The performer, force source, kind of brace and total duration.
   * @returns The prepared brace with its `set` event and foot contacts.
   * @throws {AutoMovieMotionHumanRefusal} When the entry or balance request is inadmissible.
   */
  export function brace(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBrace.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const { hold = BRACE_SECONDS, kind }: IAutoMovieMotionHumanBrace.IParams =
      context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "prepare" | "set" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: BRACE_SET, fixed: true, event: false },
        {
          name: "set",
          length: Math.max(BRACE_HELD, hold - BRACE_SET),
          fixed: true,
        },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.brace(
        context,
        { phases, time: "set", ...(kind === undefined ? {} : { kind }) },
        context.params,
      ),
      parts: [],
      interrupts: {
        stand: [
          {
            window: { start: 0, end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
      },
    });
  }

  /**
   * Lower onto the requested knee support, hold, and rise if requested.
   *
   * @param context The performer, support, kneeling style and hold.
   * @returns The prepared kneel and its settling events.
   * @throws {AutoMovieMotionHumanRefusal} When the entry, support, or hold cannot be admitted.
   */
  export function kneel(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const plan = kneeling.plan(context);
    const motion = planHumanAction(plan, context);
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "kneel", length: motion.end, fixed: true, event: false }],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] },
      base: prepareHumanPlan(motion),
      parts: [],
      interrupts: kneeling.interrupts,
      balance: kneeling.balance,
      ...(motion.decisive === undefined ? {} : { decisive: motion.decisive }),
      ...(plan.yields === undefined ? {} : { yields: plan.yields }),
    });
  }

  /** A timed pointing phrase with a free hand and a live target frame. */
  export interface IPointAt {
    /** The free hand that points. */
    side: AutoMovieHumanSide;

    /** The target whose origin the index finger aims at. */
    target: IAutoMovieMotionFrameTarget;

    /** Positive seconds from entry until the finger points at the target. */
    approach: number;

    /** Positive seconds from the point until the arm has returned to entry. */
    recovery: number;
  }

  /**
   * Point at a target and return the arm to entry.
   *
   * `point` marks the aim and is decisive. The index finger follows the target
   * while the aim is active. `relax` marks the return and opens the exit cut.
   * The target and cue times stay fixed across skill and seed.
   *
   * @param context The performer, free hand, target frame and cue lengths.
   * @returns The pointing phrase on the entry supports.
   * @throws {AutoMovieMotionHumanRefusal} An occupied or supporting hand, a
   *   nonpositive phase length, or a target or pose refused by `Reach.point`.
   */
  export function pointAt(
    context: IAutoMovieMotionHumanActionContext<IPointAt>,
  ): IAutoMovieMotionHumanPrepared {
    const { side, target, approach, recovery }: IPointAt = context.params;
    AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "point" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "approach",
            approach,
            0,
            "s",
          ),
          fixed: true,
          event: false,
        },
        {
          name: "point",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "recovery",
            recovery,
            0,
            "s",
          ),
          fixed: true,
          event: false,
        },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanReach.point(context, {
          phases,
          side,
          target,
          times: { point: "point", relax: "end" },
        }),
      ],
      decisive: "point",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: { start: "relax", end: 1 } }],
      }),
    });
  }

  /**
   * Prepare a gesture on the entry support or over a carrier.
   *
   * `strokeStart` and `strokeEnd` bound the meaningful movement. The hold
   * begins at `strokeEnd` and lasts until `retract`.
   * The carrier continues to write the channels the gesture leaves free.
   *
   * @param context The performer, gesture kind, effort and optional target.
   * @returns The prepared gesture and its named stroke boundaries.
   * @throws {AutoMovieMotionHumanRefusal} When the gesture's count, hold, bow
   *   depth, target or aimed hand shape is inadmissible, or a hand path fails.
   */
  export function gesture(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGesture.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const stroke: IAutoMovieMotionHumanGesture.IPreparedStroke =
      AutoMovieMotionHumanGesture.prepareStroke(context, context.params);
    const motion: IAutoMovieMotionHumanGesture.IBoundStroke = stroke.bind(
      stroke.phases,
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      // The prepared posture part supplies the gesture's event list.
      phases: { ...stroke.phases, events: () => [] },
      base: motion.part,
      parts: [],
      interrupts: gesturing.interrupts,
      overlay: gesturing.overlay,
      ...(motion.balanceWindow === undefined
        ? {}
        : { balanceWindow: motion.balanceWindow }),
    });
  }

  /**
   * Sit on the declared seat and hold the resulting posture.
   *
   * The seat takes the body at `seatContact`, the decisive event. A high or
   * astride seat uses the mount's contacts and the seat may move on a carrier.
   *
   * @param context The performer, seat, requested back, legs and hold.
   * @returns The prepared sit, ending on the seated base.
   * @throws {AutoMovieMotionHumanRefusal} When the seat, entry, supports or
   *   limb paths cannot admit the requested sit.
   */
  export function sit(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const seating: IAutoMovieMotionHumanBase.IPreparedSeating =
      AutoMovieMotionHumanBase.prepareSeating(context, context.params);
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "sit", length: seating.end, fixed: true, event: false }],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] },
      base: seating.part,
      parts: [],
      interrupts: sitting.interrupts,
      ...(seating.decisive === undefined ? {} : { decisive: seating.decisive }),
    });
  }

  /**
   * Type the text with both index fingers from the entry posture.
   *
   * The keyboard's `homeRow` places the keys and its `keys` surface spans
   * them. The performer keeps the entry supports. `press1` onward follow the
   * performer's seeded timing. `pauseAfter` extends the gap after its key.
   *
   * @param context The performer, keyboard, text and optional pause.
   * @returns The prepared typing posture, supports and key events.
   * @throws {AutoMovieMotionHumanRefusal} When the text or pause is invalid,
   *   the keyboard is out of reach or a cover crosses the fingertip path.
   */
  export function typeText(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTypeText.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const typing: IAutoMovieMotionHumanHand.IPreparedTyping =
      AutoMovieMotionHumanHand.prepareTyping(context, context.params);
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "typing", length: typing.end, fixed: true, event: false },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] },
      base: typing.part,
      parts: [],
    });
  }

  /** A fixed screen swipe with explicitly staged approach and withdrawal. */
  export interface ISwipeTouchscreen extends IAutoMovieMotionHumanSwipeTouchscreen {
    /** Seconds from the entered hand pose to the glass. */
    approach: number;

    /** Seconds to return to the entered hand pose after release. */
    withdraw: number;
  }

  /**
   * Reach a fixed screen, swipe along its local X axis and withdraw.
   *
   * The free index pad bears without load from `touchIn` through `touchOut`.
   * The performer retains the entry stance. All three intervals use authored
   * seconds. With no `duration`, the stroke takes the measured mean 0.2851 s.
   * A cut can leave once `withdrawn` has returned the hand to its entry pose.
   *
   * @param context The performer, screen, endpoints and three phase durations.
   * @returns The prepared hand tracks, touch window and recovery cut.
   * @throws {AutoMovieMotionHumanRefusal} For invalid seconds, an occupied hand,
   *   an unsuitable screen, an unreachable pad position or a hand crossing the glass.
   * @see https://doi.org/10.1080/00140139.2017.1313457
   */
  export function swipeTouchscreen(
    context: IAutoMovieMotionHumanActionContext<ISwipeTouchscreen>,
  ): IAutoMovieMotionHumanPrepared {
    const { prop, screen, from, to, hand = "right", duration = 0.2851, approach, withdraw }: ISwipeTouchscreen =
      context.params;
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "touchIn", length: duration, fixed: true },
        { name: "touchOut", length: withdraw, fixed: true },
        { name: "withdrawn", length: 0 },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [AutoMovieMotionHumanTrace.swipe(context, {
        phases,
        at: ["touchIn", "touchOut"],
        travel: ["approach", "withdrawn"],
        side: hand,
        screen: { type: "site", entity: prop, site: screen },
        from,
        to,
      })],
      decisive: "touchOut",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: { start: "withdrawn", end: 1 } }],
      }),
    });
  }

  /**
   * Stand quietly for `hold` seconds (1.5 when absent): both feet planted
   * where the entry left them (or landed beside each other from the air), the
   * pelvis settling over them in up to 0.5 s, the free arms hanging relaxed
   * and the body swaying a few millimetres. Existing held props stay in grip.
   *
   * Use it between actions that move the body, or to hold a performer still
   * in a shot. To stand while doing something with the arms or head, give
   * that action instead: it is performed on a standing base already.
   *
   * `hold` stays fixed at any skill or pace. `sway` is the RMS displacement in
   * metres along each horizontal axis: 3 mm at elite skill up to 4.8 mm at
   * novice skill when absent, zero for stillness. The seed changes the sway
   * path while keeping the entry, end and plants exact. `on.prop` names the
   * moving support; when absent the feet keep their entry supports. The sway
   * follows quiet-standing measurements from Prieto et al. (1996) and
   * skill-dependent balance from Perrin et al. (2002).
   *
   * Events: `settled` once the pelvis has settled over the feet.
   *
   * @example
   *   AutoMovieMotionHumanChain.subject("anna")
   *     .walk({ to: { x: 0, y: 0, z: 2 } })
   *     .stand({ hold: 2 });
   * @param context The occurrence, with the hold, sway and support bound.
   * @param side The side that signs lateral sway, the right when absent; the
   *   left mirrors only the lateral sway on the same seed.
   * @returns The prepared stand.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `hold` or `sway`
   *   (positive seconds, nonnegative metres); `base` on `base` from a seated
   *   or lying entry, or a body entering too far above the floor to settle.
   */
  export function stand(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
    side: AutoMovieHumanSide = "right",
  ): IAutoMovieMotionHumanPrepared {
    const { hold = STAND_SECONDS, sway, on } = context.params;
    AutoMovieMotionHumanRefusal.Bound.above("hold", hold, 0, "s");
    const settle: number = Math.min(STAND_SETTLE, hold);
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "settling" | "settled" | "end"
    > = AutoMovieMotionHumanPhases.sequence<"settling" | "settled">(context, {
      phases: [
        { name: "settling", length: settle, fixed: true, event: false },
        { name: "settled", length: hold - settle, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      // Every action can cut into the stand at any point in its duration.
      interrupts: {
        any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      },
      // Parts a simultaneous action can move while the stance holds.
      yields: [
        "head",
        "leftHand",
        "rightHand",
        "leftArm",
        "rightArm",
        "trunkTurn",
      ],
      phases,
      base: AutoMovieMotionHumanBase.stand(context, {
        phases,
        side,
        ...(sway === undefined ? {} : { sway }),
        ...(on === undefined ? {} : { on: on.prop }),
      }),
      parts: [],
    });
  }

  /**
   * Tilt the head toward one shoulder, hold, and return, over the entry
   * posture or a carrier that yields its head.
   *
   * One lateral roll peaks at `stroke`, holds, and returns from `relax`: rise,
   * hold and return take equal thirds of the duration, 0.9 s when absent.
   * Hadar, Steiner and Clifford Rose (1985, J Nonverbal Behav 9:214) observed
   * single-direction head movements during conversational listening. The 20
   * degree cap and the 0.9 s phrase are provisional, missing the amplitude and
   * duration of a listener's lateral head tilt. The 0.6 s minimum leaves 0.2 s
   * for the carrier's fade at each end. Without a duration, manner may vary
   * the hold.
   *
   * Events: `ready`, `strokeStart`, `stroke` and `relax`.
   *
   * @see https://doi.org/10.1007/BF00986881
   * @param context The occurrence, with the roll, duration and manner bound.
   * @returns The prepared tilt.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` when `degrees` is
   *   outside [-20, 20] or the duration is below 0.6 s.
   */
  export function headTilt(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeadTilt>,
  ): IAutoMovieMotionHumanPrepared {
    const { duration, manner } = context.params;
    const degrees: number = AutoMovieMotionHumanRefusal.Bound.within(
      "degrees",
      context.params.degrees,
      -20,
      20,
      "degrees",
    );
    const third: number =
      AutoMovieMotionHumanRefusal.Bound.least(
        "seconds",
        duration ?? 0.9,
        0.6,
        "s",
      ) / 3;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "strokeStart" | "stroke" | "strokeEnd" | "end" | "ready" | "relax"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      ...(duration === undefined && manner !== undefined ? { manner } : {}),
      phases: [
        { name: "strokeStart", length: third, fixed: true },
        { name: "stroke", length: third, still: true },
        { name: "strokeEnd", length: third, fixed: true },
      ],
      names: { start: "ready", strokeEnd: "relax" },
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      overlay: true,
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: "anytime", blend: "smooth" }],
      }),
      accepts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: "anytime", blend: "smooth" }],
      }),
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanLook.tilt(context, {
          phases,
          start: "start",
          end: "end",
          rise: third,
          fall: third,
          // `degrees` tilts toward the right shoulder; `roll` toward the left.
          roll: -degrees,
        }),
      ],
    });
  }

  /**
   * Turn the eyes, head and trunk to a target, at once or, when cued by
   * something seen or heard, after the performer's reaction time: the
   * orienting response of a bystander.
   *
   * The feet stay where they are (a stand, or the carried body under an
   * overlay), and the gaze is `AutoMovieMotionHumanLook.at`: eyes, head and
   * trunk recruited in that order, the target tracked while the look lasts.
   * Use the gaze layer to look while doing something else; this template is
   * for a gaze that is the whole performance or that must turn the trunk.
   *
   * An uncued look at a target outside the attended field, 60 degrees either
   * side of the heading (the binocular field's half width, Strasburger,
   * Rentschler and Juttner 2011, J Vis 11(5):13), is refused: declare the cue
   * that draws it. A cue delays the shift by a simple reaction to its sense
   * (`AutoMovieMotionHumanVariation.reaction`: `seen` by sight, `signal` by
   * hearing). The turn lasts as long as the slowest part takes
   * (`AutoMovieMotionHumanLook.measure`), and the look then holds the
   * performer's draw of about two fixations, 0.6 s (Henderson 2003, Trends
   * Cogn Sci 7:498), unless the author states the duration. A duration
   * shorter than the wait and the turn ends the turn where it ends.
   *
   * Events: `gazeOn` when the eyes reach the target and `settled` when the
   * head and trunk end their turn (both `AutoMovieMotionHumanLook.at`'s).
   *
   * @param context The occurrence, with the target, recruit, cue and duration
   *   bound.
   * @returns The prepared look.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `yaw` when an uncued
   *   target lies outside the attended field, or on `duration` when it is not
   *   positive.
   */
  export function look(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLook.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const cue: IAutoMovieMotionHumanLook.IParams["cue"] = context.params.cue;
    const recruit: IAutoMovieMotionHumanGaze.Recruit =
      context.params.recruit ?? "auto";
    const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
      context,
      { target: context.params.target },
    );
    const shift: IAutoMovieMotionHumanLook.IMeasured =
      AutoMovieMotionHumanLook.prepareMeasure(context, {
        target,
        recruit,
        ...(cue === undefined ? {} : { cue }),
      })(0);
    if (cue === undefined)
      AutoMovieMotionHumanRefusal.Bound.within("yaw", shift.yaw, -60, 60, "degrees");
    const reacted: IAutoMovieMotionHumanVariation.IReacted | undefined =
      cue === undefined
        ? undefined
        : AutoMovieMotionHumanVariation.reaction(context, {
            sense: cue === "signal" ? "heard" : "seen",
            stimulus: "look.cue",
          });
    const held: IAutoMovieMotionHumanVariation.IQuantified | undefined =
      context.params.duration === undefined
        ? AutoMovieMotionHumanVariation.quantity(context, { range: LOOK_HOLD })
        : undefined;
    const delay: number = reacted?.delay ?? 0;
    const settle: number = Math.max(shift.eyes, shift.head, shift.trunk);
    const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
      "duration",
      context.params.duration ?? delay + settle + held!.value,
      0,
      "s",
    );
    const react: number = Math.min(delay, duration);
    const turn: number = Math.min(settle, duration - react);
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "react" | "turn" | "track" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "react", length: react, still: true, event: false },
        { name: "turn", length: turn, fixed: true, event: false },
        {
          name: "track",
          length: duration - react - turn,
          still: true,
          event: false,
        },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      // A look holds no contact beyond the stand, so it can be cut anywhere.
      interrupts: {
        stand: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
        walk: [
          {
            window: { start: 0, end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
        look: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      },
      // Over a carrier a look claims the head, and the trunk when the shift
      // recruits it.
      overlay: true,
      phases,
      base:
        context.carrier === undefined
          ? AutoMovieMotionHumanBase.stand(context, { phases })
          : AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanLook.at(context, {
          phases,
          target,
          recruit,
          track: "live",
          start: "turn",
          end: "end",
          fall: 0,
          // A cued shift leads with the eyes; a willed one starts every part
          // together.
          ...(cue === undefined ? {} : { cue }),
          // A trunk turned on the look's own stand lets the hanging arms out
          // as a swinging arm is.
          ...(context.carrier === undefined
            ? { hanging: ["left", "right"] as const }
            : {}),
        }),
        prepareHumanPart({
          variations: [
            ...(reacted?.uses ?? []),
            ...(held === undefined ? [] : [held.use]),
          ],
        }),
      ],
    });
  }

  /**
   * Shift the weight sideways with both feet planted: the hips travel `by`
   * metres toward the performer's left (negative, the right) with the trunk
   * upright, hold, and return when a return time is given.
   *
   * A force-plate study of prolonged standing observed spontaneous lateral
   * shifts with both feet on the ground (https://stacks.cdc.gov/view/cdc/224979);
   * centre-of-pressure shifts (https://pubmed.ncbi.nlm.nih.gov/9924098/)
   * reflect the force distribution. With no duration the transfer takes the
   * performer's draw of about 0.8 s (provisional). The support is convex and
   * the hips travel straight, so a centre over the feet at the full shift is
   * over them all the way; a shift that carries it off the feet is refused.
   *
   * Cases: a held shift (`hold` alone) and a shift and return (`hold` and
   * `returnSeconds`).
   *
   * Events: `shifted` when the hips arrive, and on a return `release` when
   * they leave and `returned` at the end.
   *
   * @param context The occurrence, with the distance and timing bound.
   * @returns The prepared shift.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` when a time or the
   *   distance is out of range or the shifted centre leaves the feet; `base`
   *   when the entry is not standing.
   */
  export function shiftStandingWeight(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanShiftStandingWeight>,
  ): IAutoMovieMotionHumanPrepared {
    const { by, duration, hold = 0, returnDuration: returnSeconds } = context.params;
    AutoMovieMotionHumanRefusal.Bound.above("by", Math.abs(by), 0, "m");
    if (duration !== undefined)
      AutoMovieMotionHumanRefusal.Bound.above("duration", duration, 0, "s");
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    if (returnSeconds !== undefined)
      AutoMovieMotionHumanRefusal.Bound.above(
        "returnSeconds",
        returnSeconds,
        0,
        "s",
      );
    if (context.entry.base.kind !== "standing")
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: context.entry.base.kind,
        feasible: { kind: "alternatives", values: ["standing on both feet"] },
        reason: "a planted weight shift requires both feet planted on the ground",
        fix: "establish a standing pose on both feet before shifting",
      });
    AutoMovieMotionHumanRefusal.Bound.least(
      "by",
      AutoMovieMotionHumanBalance.prepareMeasure(context)({
        posture: placeHumanRoot(context.entry.posture, {
          point: { x: by, y: 0, z: 0 },
          yaw: 0,
        }),
      }).margin,
      0,
      "m",
    );
    const transfer: IAutoMovieMotionHumanPhases.Length = duration ?? {
      type: "range",
      range: SHIFT_TRANSFER,
    };
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "transfer" | "shifted" | "release" | "end" | "returned"
    > = AutoMovieMotionHumanPhases.sequence<
      "transfer" | "shifted" | "release",
      "returned"
    >(context, {
      ...(returnSeconds === undefined ? {} : { names: { end: "returned" } }),
      phases: [
        { name: "transfer", length: transfer, fixed: true, event: false },
        { name: "shifted", length: hold, still: true },
        ...(returnSeconds === undefined
          ? []
          : [{ name: "release" as const, length: returnSeconds, fixed: true }]),
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: {
        any: [
          {
            window: { start: "shifted", end: 1 },
            kind: "inertialize",
            entry: 0,
          },
        ],
      },
      // The planted legs carry the shift, leaving the arms, hands and head to
      // overlays.
      yields: [
        "head",
        "leftHand",
        "rightHand",
        "leftArm",
        "rightArm",
        "trunkTurn",
      ],
      phases,
      base: AutoMovieMotionHumanBase.stand(context, { phases }),
      decisive: "shifted",
      parts: [
        AutoMovieMotionHumanTrunk.lean(context, {
          phases,
          start: "start",
          end: "end",
          rise: phases.time("shifted"),
          fall:
            returnSeconds === undefined
              ? 0
              : phases.end - phases.time("release"),
          // The performer's left is a quarter turn from the facing.
          toward: { type: "heading", azimuth: by > 0 ? 90 : -90 },
          shift: Math.abs(by),
        }),
      ],
    });
  }

  /**
   * Crouch or squat in place: the hips sink over the planted feet to the knee
   * flexion the depth names, the trunk inclines over the feet, the palms bear
   * on the thighs above the knees, the body holds, then stands again.
   *
   * The depth is a knee flexion, so one depth fits every body: `partial` is
   * the parallel squat of about 100 degrees (Escamilla 2001, Med Sci Sports
   * Exerc 33:127), `full` the deep squat at the knee's range end of 150
   * degrees, inside the 141.6 degrees measured in kneeling (Acker et al. 2011,
   * J Arthroplasty 26:319) and below the 157 +- 6 degrees of a heels-up squat
   * (Hemmerich et al. 2006, J Orthop Res 24:770). The legs, the heel's rise
   * and the joints' order are `AutoMovieMotionHumanTrunk.crouch`'s, which
   * refuses a full squat with flat heels. The trunk inclines 34.7 degrees in a
   * partial squat (Kasahara et al. 2024, doi:10.5114/jhk/183066) and 32.9 in a
   * full one (Endo, Miura and Sakamoto 2020, doi:10.1589/jpts.32.391). The
   * palms bear on the thighs' fronts above the knees (Kingma, Faber and van
   * Dieen 2016, J Biomech 49:881) from the lowest pose until the rise.
   *
   * The descent takes 1.0 s for a partial squat (half a self-paced repetition,
   * Hannan and King 2022, Int J Sports Phys Ther 17:1075) and 1.22 s for a
   * full one, the square root of its greater knee travel (Flash and Hogan
   * 1985), at a hip height of 0.53 of the 1.753 m reference stature (Winter;
   * Fryar et al. 2021), scaled by dynamic similarity (Alexander 1984). The
   * manner times the moving phases; the hold lasts `hold` seconds, 1 when
   * absent, and the rise as long as the descent.
   *
   * Cases: a parallel squat (`depth: "partial"`, heels flat) and a deep squat
   * (`depth: "full"`, heels up).
   *
   * Events: `descend` at the start, `lowest` and `ascend`.
   *
   * @param context The occurrence, with the depth, heels, hold and manner
   *   bound.
   * @returns The prepared crouch.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `hold` when it is
   *   negative; as `AutoMovieMotionHumanTrunk.crouch` refuses a depth the
   *   hip's range leaves no room for.
   */
  export function crouch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrouch.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const depth: IAutoMovieMotionHumanCrouch.Depth =
      context.params.depth ?? "partial";
    const down: IAutoMovieMotionHumanPhases.Length = {
      type: "scaled",
      duration: CROUCH_DESCENT[depth],
      by: "hipHeight",
      reference: 0.53 * 1.753,
    };
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "descend" | "lowest" | "ascend" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      ...(context.params.manner === undefined
        ? {}
        : { manner: context.params.manner }),
      phases: [
        { name: "descend", length: down },
        {
          name: "lowest",
          length: AutoMovieMotionHumanRefusal.Bound.least(
            "hold",
            context.params.hold ?? 1,
            0,
            "s",
          ),
          still: true,
        },
        { name: "ascend", length: down },
      ],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.stand(context, { phases });
    const crouched: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanTrunk.crouch(context, {
        phases,
        start: "descend",
        end: "end",
        rise: phases.time("lowest") - phases.time("descend"),
        fall: phases.time("end") - phases.time("ascend"),
        depth: {
          type: "knee",
          degrees: CROUCH_KNEE[depth],
          heels: context.params.heels ?? (depth === "full" ? "up" : "flat"),
        },
        pitch: CROUCH_INCLINE[depth],
      });
    const lowered: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [base, crouched]);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      // A crouch stands up at any time, and kneels or handles a low thing
      // from its lowest pose.
      interrupts: {
        stand: [
          {
            window: { start: 0, end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
        crouch: [
          {
            window: { start: "ascend", end: 1 },
            kind: "inertialize",
            entry: 0,
          },
        ],
        kneel: [
          {
            window: { start: "lowest", end: "ascend" },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
        pickUp: [
          {
            window: { start: "lowest", end: "ascend" },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
        putDown: [
          {
            window: { start: "lowest", end: "ascend" },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
      },
      // The feet carry the body, leaving the resting arms and head to
      // overlays.
      yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
      // The trunk's inclination peaks near the deepest posture (Kasahara et
      // al. 2024), so a balance turns the trunk while the low pose holds.
      balance: {
        by: "trunk",
        from: { event: "lowest" },
        to: { event: "ascend" },
      },
      phases,
      base,
      decisive: "lowest",
      parts: [
        crouched,
        AutoMovieMotionHumanBearing.bear(lowered, {
          phases,
          effector: { type: "hand", side: "left", surface: "palm" },
          target: { type: "place", name: "aboveKnee", side: "left" },
          start: "lowest",
          end: "ascend",
        }),
        AutoMovieMotionHumanBearing.bear(lowered, {
          phases,
          effector: { type: "hand", side: "right", surface: "palm" },
          target: { type: "place", name: "aboveKnee", side: "right" },
          start: "lowest",
          end: "ascend",
        }),
      ],
    });
  }
}

type LeanOnInstant = "start" | "approach" | "contact" | "release" | "end";

/** The sole's entry point and heading on the fixed floor. */
function leanOnSole(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBase.ISupportContact<LeanOnInstant> {
  const sole: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    {
      target: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    },
  )(0);
  const heading: number = AutoMovieMotionHumanFoot.attitude(
    context.entry.feet[side].rotation,
  ).heading;
  return {
    effector: { type: "foot", side, point: "sole" },
    target: {
      type: "world",
      transform: {
        position: sole.position,
        rotation: AutoMovieMotionHumanPose.heading({
          yaw: heading,
          pitch: 0,
          roll: 0,
        }),
      },
    },
    start: "start",
    end: "end",
  };
}

/*
 * The time before the expected force at which the stance is set. Early
 * postural adjustments begin 400 to 500 ms before a predictable impact
 * (Krishnan, Latash and Aruin 2012, Clin Neurophysiol 123:1016).
 */
const BRACE_SET: number = 0.5;

/* The minimum visible hold and the default total duration, seconds. */
const BRACE_HELD: number = 0.2;
const BRACE_SECONDS: number = 1.5;

/*
 * A crouch's knee flexion at the lowest pose by depth, degrees (Escamilla
 * 2001; the range table's end for `full`).
 */
const CROUCH_KNEE: Readonly<Record<IAutoMovieMotionHumanCrouch.Depth, number>> =
  { partial: 100, full: 150 };

/*
 * A crouch's forward inclination at the lowest pose, degrees: the measured
 * 34.7 degree mean at 107.2 degrees of knee flexion (Kasahara et al. 2024) and
 * the mean of the 33.2 and 32.6 degree C7-L5 means of the deep squat (Endo,
 * Miura and Sakamoto 2020, Table 1).
 */
const CROUCH_INCLINE: Readonly<
  Record<IAutoMovieMotionHumanCrouch.Depth, number>
> = { partial: 34.7, full: 32.9 };

/*
 * A crouch's descent seconds by depth at the reference hip height: half of a
 * self-paced squat's 1.92 s repetition (Hannan and King 2022), and that times
 * the square root of 150 / 100 for the full squat's greater knee travel.
 */
const CROUCH_DESCENT: Readonly<
  Record<IAutoMovieMotionHumanCrouch.Depth, number>
> = { partial: 1.0, full: 1.2247 };

/*
 * How long a look holds after it settles when the author states no duration,
 * seconds: about two fixations of scene viewing, whose mean is near 0.3 s
 * (Henderson 2003, Trends Cogn Sci 7:498), scattered as fixation durations
 * are.
 */
const LOOK_HOLD: IAutoMovieMotionHumanVariation.IRange = {
  key: "look.hold",
  novice: 0.6,
  elite: 0.6,
  unit: "s",
  axis: "timing",
  scatter: [0.3, 0.3],
  source: {
    type: "provisional",
    missing:
      "how long a bystander's orienting gaze dwells on what drew it, from eye tracking",
  },
};

/*
 * A weight shift's transfer seconds when none is given, varied by the
 * performer's draw.
 */
const SHIFT_TRANSFER: IAutoMovieMotionHumanVariation.IRange = {
  key: "shiftStandingWeight.transfer",
  novice: 0.8,
  elite: 0.8,
  unit: "s",
  axis: "timing",
  scatter: [0.15, 0.1],
  source: {
    type: "provisional",
    missing:
      "the duration of a deliberate lateral weight transfer in quiet standing, from force-plate studies",
  },
};
