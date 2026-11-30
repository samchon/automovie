import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionInfluence,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanHead } from "../compose/internal/AutoMovieMotionHumanHead";
import { HumanGaze } from "../everyday/internal/HumanGaze";
import { HumanArmSwing } from "../posture/internal/HumanArmSwing";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";

/**
 * Turns the gaze: the eyes' lines brought onto a target, with the eyes, the
 * head and the trunk recruited in that order as the target lies farther from
 * where the body faces.
 *
 * Gaze shifts recruit the eyes first and the head only beyond about 15 degrees
 * of eccentricity (Freedman 2008, Exp Brain Res 190:369), and large turns
 * recruit the eyes, head and trunk in that order (Hollands, Ziavra and
 * Bronstein 2004, Exp Brain Res 154:261). The split keeps the eyes within the
 * defaults' `gaze.eyeShare` of the head's line, gives the head and neck the
 * rest up to `gaze.headShare` of yaw (and 40 degrees down and 30 up,
 * provisional), and gives the chest and the lumbar spine the yaw beyond that up
 * to 40 degrees (provisional), 0.6 and 0.4. What none of them can hold stays on
 * the eyes, clamped to their range, so a target far behind the body is visibly
 * short. The split is a closed form of the target's direction, with no flip
 * detection, and each eye is solved exactly against the head it rides at every
 * second, so the eyes hold the target while the head catches up, as the
 * vestibulo-ocular reflex does.
 *
 * Use it for where a performer looks and for the head's own roll. Pointing a
 * hand, a finger or a held prop at a target is a reach, not a look. A twist of
 * the trunk with no target is `AutoMovieMotionHumanTrunk.turn`'s. Skill and
 * seed change nothing here: the timings follow the shift's amplitude.
 */
export namespace AutoMovieMotionHumanLook {
  /**
   * Measures a gaze shift: the target's direction from the eyes and how long
   * the eyes, the head and the trunk take to turn onto it.
   *
   * The eyes take a saccade of the shift's amplitude, at most twice the
   * defaults' `gaze.eyeShare`, on the main sequence (2.2 ms per degree plus 21
   * ms; Bahill, Clark and Stark 1975). The head and the trunk each take 0.15 s
   * plus 0.004 s per degree of their own share of the shift (provisional, after
   * Zangemeister and Stark 1981). The measure is pure: it reads the posture and
   * the target and plans nothing.
   *
   * Use it to size an act's phases around a look before calling `at`: a turn
   * phase as long as the slowest part, or a refusal of a target outside the
   * field a performer attends to. It returns no part.
   *
   * @param context The occurrence's context.
   * @param props The target, the recruit, the second and the posture the shift
   *   starts from.
   * @returns The direction, degrees, and the parts' turn times, seconds.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanFrame.at`
   *   refuses the target (fix: name a target the act can read).
   */
  export function measure(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanLook.IMeasure,
  ): IAutoMovieMotionHumanLook.IMeasured {
    return shift(context, props, shares(context, [])).measured;
  }

  /**
   * Looks at a frame target over a window: the eyes, then the head, then the
   * trunk turn onto it as `recruit` allows, and turn back by the window's
   * close.
   *
   * Use it for a glance, a look that follows a moving thing, or the gaze of a
   * whole action; give `fall: 0` for a look that holds to the act's end, and
   * `recruit: "eyes"` or `"head"` to keep the trunk out. For a head roll with
   * no target use `tilt`; for a nod or a shake use
   * `AutoMovieMotionHumanRepeat.of` with an aim stroke on the head.
   *
   * Each part turns in and back on its own time, the shift's measure
   * (`measure`) at the window's opening on the posture the act was entered in;
   * a stated `rise` or `fall` times the head and the trunk instead, and the
   * eyes on the shorter of it and their own. A ramp too long for the window is
   * shortened with its pair in proportion. A `live` target, the default, is
   * read at every second, so the gaze pursues it; a `frozen` one is read once,
   * at the window's opening. With a `cue`, a target the performer could not
   * foresee, the eyes start at the window's opening and the head and the trunk
   * 0.0325 s later, as the saccade leads the head by 25 to 40 ms (Zangemeister
   * and Stark 1982); without one the look is willed toward a known place and
   * every part starts at the opening. A target the shift's measure found on one
   * side keeps the turn on that side when it crosses straight behind the body.
   * When the head may join, the split's eye and head shares are the defaults
   * `gaze.eyeShare` and `gaze.headShare`, which the part reports.
   *
   * With `hanging`, the named arms are let out as a swinging arm is when the
   * shift turns the trunk, so the turn does not carry them across the thighs.
   *
   * The part is one `aim`-stage modifier on the head, on the trunk when the
   * trunk may join (`auto` or `trunk`), and on the hanging arms, named
   * `look.at` with its window's instants and its target. Its influence is the
   * window at `peak`; the parts' ramps weigh them inside it, so the look leaves
   * and returns to the posture before it continuously. The part's events are
   * `gazeOn`, when the eyes reach the target, and `settled`, when the last part
   * ends its turn.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the target, the recruit, the tracking,
   *   the reaction delay and the hanging arms.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as the phases' influence
   *   refuses its window: on `to` when it does not follow `from`, on `rise` or
   *   `fall` when the ramps exceed the window, on `peak` outside 0 to 1 (fix:
   *   close the window after it opens, with ramps that fit and a peak from 0 to
   *   1); and as `AutoMovieMotionHumanFrame.at` refuses the target (fix: name a
   *   target the act can read).
   */
  export function at<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanLook.IAt<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const window: IAutoMovieMotionInfluence = props.phases.influence(props);
    const recruit: IAutoMovieMotionHumanGaze.Recruit = props.recruit ?? "auto";
    const live: boolean = (props.track ?? "live") === "live";
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    // The eyes alone split nothing, so their look reads no shares.
    const split: HumanGaze.IShares | undefined =
      recruit === "eyes" ? undefined : shares(context, uses);
    const opening: IShift = shift(
      context,
      { target: props.target, recruit, seconds: window.from },
      split ?? SHARES,
    );
    const turns: IAutoMovieMotionHumanLook.IMeasured = opening.measured;
    // The head and the trunk wait after the eyes for a target the performer
    // could not foresee, never past the window's close.
    const lag: number =
      props.cue === undefined ? 0 : Math.min(CUED_LAG, window.to - window.from);
    function ramps(own: number, eyes: boolean): IAutoMovieMotionInfluence {
      const from: number = window.from + (eyes ? 0 : lag);
      const span: number = window.to - from;
      const rise: number =
        props.rise === undefined
          ? own
          : eyes
            ? Math.min(props.rise, own)
            : props.rise;
      const fall: number =
        props.fall === undefined
          ? own
          : eyes
            ? Math.min(props.fall, own)
            : props.fall;
      // A ramp pair longer than the window is shortened in proportion.
      const scale: number = rise + fall > span ? span / (rise + fall) : 1;
      return {
        from,
        to: window.to,
        rise: rise * scale,
        fall: fall * scale,
        peak: 1,
      };
    }
    const eyes: IAutoMovieMotionInfluence = ramps(turns.eyes, true);
    const head: IAutoMovieMotionInfluence = ramps(turns.head, false);
    const trunk: IAutoMovieMotionInfluence = ramps(turns.trunk, false);
    const turnsTrunk: boolean = TRUNK_RECRUITS.includes(recruit);
    const hanging: readonly AutoMovieHumanSide[] =
      turnsTrunk && opening.split.trunk !== 0 ? (props.hanging ?? []) : [];
    function point(
      seconds: number,
      before?: IAutoMovieMotionHumanPrimitive.Reader,
    ): IAutoMovieVector3 {
      return AutoMovieMotionHumanFrame.at(context, {
        target: props.target,
        seconds: live ? seconds : window.from,
        before,
        delay: props.delay,
      }).position;
    }
    const modifier: IAutoMovieMotionHumanModifier = {
      name: `look.at ${props.from}-${props.to} ${JSON.stringify(props.target)}`,
      stage: "aim",
      channels: [
        "head",
        ...(turnsTrunk ? (["trunk"] as const) : []),
        ...hanging.map(
          (side: AutoMovieHumanSide): AutoMovieMotionHumanChannel =>
            `${side}Arm`,
        ),
      ],
      // The parts' own ramps weigh them inside the window, so the influence
      // only places the window and scales it by the peak.
      influence: {
        from: window.from,
        to: window.to,
        rise: 0,
        fall: 0,
        peak: window.peak,
      },
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        const weights: IAutoMovieMotionHumanGaze.IAimWeights = {
          eyes: AutoMovieEngineMotionStack.weight(eyes, write.seconds),
          head:
            recruit === "eyes"
              ? 0
              : AutoMovieEngineMotionStack.weight(head, write.seconds),
          trunk: AutoMovieEngineMotionStack.weight(trunk, write.seconds),
        };
        if (weights.eyes === 0 && weights.head === 0 && weights.trunk === 0)
          return write.posture;
        const target: IAutoMovieVector3 = point(write.seconds, write.before);
        // The target's direction now, kept on the side the shift took at the
        // opening: a target straight behind, whose yaw crosses from +180 to
        // -180 as the body sways, keeps the turn on that side.
        const now: IAutoMovieMotionHumanGaze.IDirectionResult =
          HumanGaze.direction(context.body, write.posture, target);
        const aimed: IAutoMovieMotionHumanPosture = HumanGaze.aim(
          context.body,
          write.posture,
          target,
          recruit,
          weights,
          undefined,
          {
            pitch: now.pitch,
            yaw: now.yaw + 360 * Math.round((turns.yaw - now.yaw) / 360),
          },
          split,
        );
        return hanging.length === 0
          ? aimed
          : HumanArmSwing(context.body, aimed, hanging);
      },
    };
    const duration: number = props.phases.duration;
    const events: IAutoMovieMotionEvent[] = [
      {
        name: "gazeOn",
        share: Math.min(1, (window.from + eyes.rise) / duration),
      },
      {
        name: "settled",
        share: Math.min(
          1,
          Math.max(
            eyes.from + eyes.rise,
            head.from + head.rise,
            trunk.from + trunk.rise,
          ) / duration,
        ),
      },
    ];
    return {
      primitives: [],
      modifiers: [modifier],
      events,
      claims: [],
      defaults: uses,
      leans: [],
      attachments: [],
    };
  }

  /**
   * Tilts the head toward one shoulder and back over a window, with no target
   * to look at.
   *
   * The roll is a lateral flexion shared half by the neck and half by the head,
   * the two joints of the cervical chain the rig has, added to what the posture
   * before it holds. A nod or a shake is `AutoMovieMotionHumanRepeat.of` with
   * an `aim` stroke on the head.
   *
   * Use it for a quizzical or listening tilt, alone or over a look from `at`; a
   * lean of the whole trunk to the side is `AutoMovieMotionHumanTrunk.lean`.
   * `roll` is in degrees, positive toward the performer's left shoulder; the
   * cervical range bounds it, about 45 degrees either way. Skill and seed
   * change nothing here.
   *
   * The part is one `layer`-stage modifier on the head, named `look.tilt` with
   * its window's instants, so it adds to a look's aim; its influence weighs the
   * roll. It claims no channel, reports no defaults and emits no events.
   *
   * @param _context The occurrence's context, which a roll does not read.
   * @param props The phases, the window and the roll.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as the phases' influence
   *   refuses its window: on `to` when it does not follow `from`, on `rise` or
   *   `fall` when the ramps exceed the window, on `peak` outside 0 to 1 (fix:
   *   close the window after it opens, with ramps that fit and a peak from 0 to
   *   1).
   */
  export function tilt<Instant extends string>(
    _context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanLook.ITilt<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    // The side bend is about each cervical joint's +Z, negative toward the
    // performer's left (`AutoMovieEngineHumanoidJointAxes`), so a roll to the
    // left is a negative abduction.
    const added: IAutoMovieMotionHumanJoints.Angles =
      AutoMovieMotionHumanHead.share(1, -props.roll);
    const modifier: IAutoMovieMotionHumanModifier = {
      name: `look.tilt ${props.from}-${props.to}`,
      stage: "layer",
      channels: HEAD,
      influence: props.phases.influence(props),
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...write.posture.joints,
        };
        for (const bone of ["neck", "head"] as const) {
          const was: readonly [number, number, number] = joints[bone] ?? [
            0, 0, 0,
          ];
          const more: readonly [number, number, number] = added[bone]!;
          joints[bone] = [was[0] + more[0], was[1] + more[1], was[2] + more[2]];
        }
        return { ...write.posture, joints };
      },
    };
    return {
      primitives: [],
      modifiers: [modifier],
      events: [],
      claims: [],
      defaults: [],
      leans: [],
      attachments: [],
    };
  }
}

/*
 * The head channel alone.
 */
const HEAD: readonly AutoMovieMotionHumanChannel[] = ["head"];

/*
 * How long the head and the trunk wait after the eyes in a look at a target
 * the performer could not foresee, seconds: the midpoint of the 25 to 40 ms by
 * which the saccade leads the head toward an unpredictable target
 * (Zangemeister and Stark 1982, Exp Neurol 77:563, as Hooge, Niehorster,
 * Nystrom and Hessels 2024, Behav Res Methods 56:5820, restate it). The
 * head starts with the eyes toward a place the performer knows, as it starts
 * with or before them toward a predictable target (Moschner and Zangemeister
 * 1993, Neurol Res 15:417). The trunk is
 * started with the head (provisional; missing: the trunk's onset after the
 * head in a gaze shift on planted feet).
 */
const CUED_LAG: number = 0.0325;

/*
 * The recruits under which the trunk joins a gaze.
 */
const TRUNK_RECRUITS: readonly IAutoMovieMotionHumanGaze.Recruit[] = [
  "auto",
  "trunk",
];

/*
 * The split's shares when the defaults are not read: the eyes alone use none.
 */
const SHARES: HumanGaze.IShares = {
  eyes: HumanGaze.EYES,
  head: HumanGaze.HEAD.yaw,
};

/*
 * A gaze shift as the owner plans it: its measure and its split.
 */
interface IShift {
  measured: IAutoMovieMotionHumanLook.IMeasured;
  split: IAutoMovieMotionHumanGaze.ISplit;
}

/*
 * The split's shares from the defaults, their uses recorded.
 */
function shares(
  context: IAutoMovieMotionHumanActionContext,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): HumanGaze.IShares {
  return {
    eyes: defaulted(context, "gaze.eyeShare", uses),
    head: defaulted(context, "gaze.headShare", uses),
  };
}

/*
 * A gaze shift's direction, split and turn times on a posture.
 */
function shift(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanLook.IMeasure,
  split: HumanGaze.IShares,
): IShift {
  const posture: IAutoMovieMotionHumanPosture =
    props.posture ?? context.entry.posture;
  const direction: IAutoMovieMotionHumanGaze.IDirectionResult =
    HumanGaze.direction(
      context.body,
      posture,
      AutoMovieMotionHumanFrame.at(context, {
        target: props.target,
        seconds: props.seconds,
      }).position,
    );
  const parts: IAutoMovieMotionHumanGaze.ISplit = HumanGaze.split(
    direction.yaw,
    direction.pitch,
    props.recruit ?? "auto",
    split,
  );
  return {
    measured: {
      yaw: direction.yaw,
      pitch: direction.pitch,
      // The eye's own saccade saturates near twice its share in head-free
      // gaze shifts, the head carrying the rest (Freedman and Sparks 1997).
      eyes: HumanGaze.saccade(
        Math.min(Math.hypot(direction.yaw, direction.pitch), 2 * split.eyes),
      ),
      head: HumanGaze.turn(Math.hypot(parts.head.yaw, parts.head.pitch)),
      trunk: HumanGaze.turn(parts.trunk),
    },
    split: parts,
  };
}

/*
 * A numeric default's value for this occurrence, its use recorded.
 */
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
