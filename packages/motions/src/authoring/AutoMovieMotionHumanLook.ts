import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionChain,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionChain,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionInfluence,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanChainPlaced } from "../compose/internal/IHumanChainPlaced";
import type { IHumanChainPrepared } from "../compose/internal/IHumanChainPrepared";
import type { IHumanGazeShares } from "../compose/internal/IHumanGazeShares";
import type { IHumanGazeTiming } from "../compose/internal/IHumanGazeTiming";
import { humanChainBetween } from "../compose/internal/humanChainBetween";
import { motionHumanChannel } from "../compose/internal/motionHumanChannel";
import { prepareHumanChain } from "../compose/internal/prepareHumanChain";
import { prepareHumanChainPlace } from "../compose/internal/prepareHumanChainPlace";
import { prepareHumanChainWrite } from "../compose/internal/prepareHumanChainWrite";
import { prepareHumanGazeAim } from "../compose/internal/prepareHumanGazeAim";
import { prepareHumanGazeDirection } from "../compose/internal/prepareHumanGazeDirection";
import { prepareHumanGazeSaccade } from "../compose/internal/prepareHumanGazeSaccade";
import { prepareHumanGazeTurn } from "../compose/internal/prepareHumanGazeTurn";
import { prepareHumanHeadShare } from "../compose/internal/prepareHumanHeadShare";
import { prepareSplitHumanGaze } from "../compose/internal/prepareSplitHumanGaze";
import type { IHumanTrackKeys } from "../compose/prepared/IHumanTrackKeys";
import { prepareHumanAimTrack } from "../compose/prepared/prepareHumanAimTrack";
import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { prepareHumanArmSwing } from "../posture/internal/prepareHumanArmSwing";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "./AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import type { IHumanFrameReader } from "./internal/IHumanFrameReader";
import { humanInfluenceKeys } from "./internal/humanInfluenceKeys";
import { planGlances } from "./internal/planGlances";
import { planGroupGlances } from "./internal/planGroupGlances";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";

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
 * rest up to `gaze.headShare` of yaw, `gaze.headDown` down and `gaze.headUp`
 * up, and gives the chest and the lumbar spine the yaw beyond that up to
 * `gaze.trunkYaw`, divided by `trunk.twist.thoracic` and `trunk.twist.lumbar`.
 * What none of them can hold stays on the eyes, clamped to their range, so a
 * target far behind the body is visibly short. The split is a closed form of
 * the target's direction, with no flip detection, and each eye is solved
 * exactly against the head it rides at every second, so the eyes hold the
 * target while the head catches up, as the vestibulo-ocular reflex does.
 *
 * Use it for where a performer looks, for the head's own roll, and for
 * pointing a bone's or a held prop's axis at a target (`aim`). Use
 * `AutoMovieMotionHumanTrunk.turn` for a twist with no target. Proficiency
 * sets the quiet-eye duration when `at` prepares a movement, and proficiency
 * and seed can choose the roll when `tilt` has a range.
 *
 * The example looks at a partner's face for the whole act; the gaze follows
 * the face as the partner moves, since another performer's site is read live.
 *
 * @example
 *   const gaze = AutoMovieMotionHumanLook.at(context, {
 *     phases,
 *     from: "start",
 *     to: "end",
 *     target: { type: "site", entity: "partner", site: "face" },
 *   });
 */
export namespace AutoMovieMotionHumanLook {
  /** The timing and admission inputs of an orienting response. */
  export interface IOrienting {
    /** The frame the gaze turns to. */
    target: IAutoMovieMotionFrameTarget;

    /** The parts the gaze can recruit, automatically when absent. */
    recruit?: IAutoMovieMotionHumanGaze.Recruit;

    /** The stimulus that starts a reaction, immediately when absent. */
    cue?: IAutoMovieMotionHumanLook.IParams["cue"];

    /** Optional horizontal half-width of the uncued field, in degrees. */
    field?: number;

    /** Fixed action seconds, when supplied. */
    duration?: number;

    /** The performer-specific tracking dwell when duration is absent. */
    hold: IAutoMovieMotionHumanVariation.IRange;
  }

  /** The response clock and the variation draws it used. */
  export interface IOriented {
    /** Reaction, turn and tracking intervals in film seconds. */
    phases: IAutoMovieMotionHumanPhases<
      "start" | "react" | "turn" | "track" | "end"
    >;

    /** The reaction and dwell variation entries for the plan. */
    timing: IAutoMovieMotionHumanPreparedPart;
  }

  /**
   * Measure an orienting response and lay out reaction, turn and tracking.
   *
   * Measure the longest recruited turn at the entry posture. An uncued
   * response starts at once and respects a supplied field of attention.
   * A stimulus supplies the matching reaction delay. With an authored total,
   * the reaction and turn are clipped in order and tracking uses the rest.
   *
   * @param context The performer, entry and variation streams.
   * @param props The target, field, cue, recruitment and timing.
   * @returns The phases and the variation reads used to time them.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `yaw` outside the
   *   uncued field, or on `duration` for a nonpositive authored duration.
   */
  export function orienting(
    context: IAutoMovieMotionHumanActionContext,
    props: IOrienting,
  ): IOriented {
    const { cue, duration, field, hold, recruit, target }: IOrienting = props;
    const shift: IAutoMovieMotionHumanLook.IMeasured = prepareMeasure(context, {
      target,
      ...(recruit === undefined ? {} : { recruit }),
      ...(cue === undefined ? {} : { cue }),
    })(0);
    if (cue === undefined && field !== undefined)
      AutoMovieMotionHumanRefusal.Bound.within(
        "yaw",
        shift.yaw,
        -field,
        field,
        "degrees",
      );
    const reacted: IAutoMovieMotionHumanVariation.IReacted | undefined =
      cue === undefined
        ? undefined
        : AutoMovieMotionHumanVariation.reaction(context, {
            sense: cue === "signal" ? "heard" : "seen",
            stimulus: "look.cue",
          });
    const held: IAutoMovieMotionHumanVariation.IQuantified | undefined =
      duration === undefined
        ? AutoMovieMotionHumanVariation.quantity(context, { range: hold })
        : undefined;
    const delay: number = reacted?.delay ?? 0;
    const settle: number = Math.max(shift.eyes, shift.head, shift.trunk);
    const reaction: IAutoMovieMotionHumanPhases.IFittedDuration | undefined =
      duration === undefined
        ? undefined
        : AutoMovieMotionHumanPhases.fit(
            AutoMovieMotionHumanRefusal.Bound.above(
              "duration",
              duration,
              0,
              "s",
            ),
            delay,
          );
    const turn: IAutoMovieMotionHumanPhases.IFittedDuration | undefined =
      reaction === undefined
        ? undefined
        : AutoMovieMotionHumanPhases.fit(reaction.remaining, settle);
    return {
      phases: AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "react",
            length: reaction?.opening ?? delay,
            still: true,
            event: false,
          },
          {
            name: "turn",
            length: turn?.opening ?? settle,
            fixed: true,
            event: false,
          },
          {
            name: "track",
            length: turn?.remaining ?? held!.value,
            still: true,
            event: false,
          },
        ],
      }),
      timing: prepareHumanPart({
        variations: [
          ...(reacted?.uses ?? []),
          ...(held === undefined ? [] : [held.use]),
        ],
      }),
    };
  }

  /**
   * Prepares measuring a gaze shift: the target's direction from the eyes and
   * how long the eyes, the head and the trunk take to turn onto it.
   *
   * The eyes take a saccade of the shift's amplitude, at most twice the
   * defaults' `gaze.eyeShare`, on the main sequence (`gaze.saccadeRate` per
   * degree plus `gaze.saccadeBase`; Bahill, Clark and Stark 1975). The head and
   * the trunk each take `gaze.turnBase` plus `gaze.turnRate` per degree of
   * their own share of the shift (provisional, after Zangemeister and Stark
   * 1981). With a `cue`, the head's and the trunk's
   * times include the lag by which `at` starts them after the eyes, so the
   * slowest part's time is when a cued look settles. The measure is pure: it
   * reads the posture and the target and plans nothing.
   *
   * Use it to size an act's phases around a look before calling `at`: a turn
   * phase as long as the slowest part, or a refusal of a target outside the
   * field a performer attends to. It returns no part.
   *
   * @param context The occurrence's context.
   * @param props The target, the recruit and the cue.
   * @returns The reader, at `t` seconds of the action and on the posture the
   *   shift starts from, the entry's when absent: the direction, degrees, and
   *   the parts' turn times, seconds.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanFrame.prepareAt`
   *   refuses the target (fix: name a target the act can read).
   */
  export function prepareMeasure(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<
      IAutoMovieMotionHumanLook.IMeasure,
      "target" | "recruit" | "cue"
    >,
  ): (
    t: number,
    posture?: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanLook.IMeasured {
    const cued: boolean = props.cue !== undefined;
    const read: IGaze = gaze(context, props.recruit ?? "auto", cued);
    const shift: ReturnType<typeof prepareShift> = prepareShift(
      context,
      props,
      read,
    );
    return (
      t: number,
      posture?: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanLook.IMeasured => {
      const measured: IAutoMovieMotionHumanLook.IMeasured = shift(
        t,
        posture,
      ).measured;
      if (!cued) return measured;
      // A cued head and trunk start after the eyes, as `at` starts them.
      return {
        ...measured,
        head: measured.head > 0 ? measured.head + read.lag : 0,
        trunk: measured.trunk > 0 ? measured.trunk + read.lag : 0,
      };
    };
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
   * (`prepareMeasure`) at the window's opening on the posture the act was entered in;
   * a stated `rise` or `fall` times the head and the trunk instead, and the
   * eyes on the shorter of it and their own. A ramp too long for the window is
   * shortened with its pair in proportion. A `live` target, the default, is
   * read where each part reaches it and where it starts back, and the gaze is
   * fitted there, so it follows the target between those keys; a `frozen` one
   * is read once, at the window's opening. With a `cue`, a target the performer could not
   * foresee, the eyes start at the window's opening and the head and the trunk
   * `gaze.cuedLag` later, as the saccade leads the head by 25 to 40 ms
   * (Zangemeister and Stark 1982); without one the look is willed toward a
   * known place and every part starts at the opening. A target the shift's
   * measure found on one side keeps the turn on that side when it crosses
   * straight behind the body. The part reports the gaze defaults its recruit
   * reads: the eyes' share and the timing always, the head's shares when the
   * head may join, the trunk's yaw and its spine split when the trunk may
   * join, and the cued lag with a `cue`.
   *
   * With `hanging`, the named arms are let out as a swinging arm is when the
   * shift turns the trunk, so the turn does not carry them across the thighs.
   *
   * With `quiet`, the look is an aimed movement's quiet eye: the window opens
   * early enough that the eyes rest on the target the performer's quiet-eye
   * duration before the movement opens (`AutoMovieMotionHumanVariation.
   * anticipation`, longer for an elite; Vickers 1996), and closes no sooner
   * than its fall after the decisive instant, within the act; the reading is
   * the part's `variations`. Skill reaches the look only there.
   *
   * The gaze is fitted on the posture the act was entered in, once per key.
   * The part is joint tracks, each weighed by its part's ramps at `peak`, so
   * the look leaves and returns to the posture before it continuously: the
   * eyes' and, unless `recruit` is `eyes`, the neck's and the head's angles
   * replace those beneath; when the trunk may join (`auto` or `trunk`), its
   * twist is added to the chest and the lumbar spine, and the hanging arms'
   * angles replace theirs. The part's events are `gazeOn`, when the eyes reach
   * the target, and `settled`, when the last part ends its turn.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the target, the recruit, the tracking,
   *   the reaction delay and the hanging arms.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as the phases' influence
   *   refuses its window: on `to` when it does not follow `from`, on `rise` or
   *   `fall` when the ramps exceed the window, on `peak` outside 0 to 1 (fix:
   *   close the window after it opens, with ramps that fit and a peak from 0 to
   *   1); and as `AutoMovieMotionHumanFrame.prepareAt` refuses the target (fix: name a
   *   target the act can read).
   */
  export function at<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanLook.IAt<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const given: IAutoMovieMotionInfluence = props.phases.influence(props);
    const recruit: IAutoMovieMotionHumanGaze.Recruit = props.recruit ?? "auto";
    const live: boolean = (props.track ?? "live") === "live";
    // Only the shares the recruited parts use are read and reported.
    const read: IGaze = gaze(context, recruit, props.cue !== undefined);
    const shift: ReturnType<typeof prepareShift> = prepareShift(
      context,
      { target: props.target, recruit },
      read,
    );
    const first: IShift = shift(given.start);
    // A quiet eye moves the window to hold the gaze before and through the
    // aimed movement; the shift is measured again where the window opens.
    const quiet: IQuieted = quieted(context, props, given, first.measured.eyes);
    const window: IAutoMovieMotionInfluence = quiet.window;
    const opening: IShift =
      window.start === given.start ? first : shift(window.start);
    const turns: IAutoMovieMotionHumanLook.IMeasured = opening.measured;
    // The head and the trunk wait after the eyes for a target the performer
    // could not foresee, never past the window's close.
    const lag: number = Math.min(read.lag, window.end - window.start);
    function ramps(own: number, eyes: boolean): IAutoMovieMotionInfluence {
      const start: number = window.start + (eyes ? 0 : lag);
      const span: number = window.end - start;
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
        start: start,
        end: window.end,
        rise: rise * scale,
        fall: fall * scale,
        peak: window.peak,
      };
    }
    const eyes: IAutoMovieMotionInfluence = ramps(turns.eyes, true);
    const head: IAutoMovieMotionInfluence = ramps(turns.head, false);
    const trunk: IAutoMovieMotionInfluence = ramps(turns.trunk, false);
    const turnsTrunk: boolean = recruit === "auto" || recruit === "trunk";
    const hanging: readonly AutoMovieHumanSide[] =
      turnsTrunk && opening.split.trunk !== 0 ? (props.hanging ?? []) : [];
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const target: (t: number) => IAutoMovieRigidTransform =
      AutoMovieMotionHumanFrame.prepareAt(context, {
        target: props.target,
        delay: props.delay,
      });
    // The gaze fitted once at each key, the target read there, the turn kept
    // on the side the opening's measure took: a target straight behind, whose
    // yaw crosses from +180 to -180, keeps the turn on that side.
    const direction: ReturnType<typeof prepareHumanGazeDirection> =
      prepareHumanGazeDirection(context.body);
    const aim: ReturnType<typeof prepareHumanGazeAim> = prepareHumanGazeAim(
      context.body,
      recruit,
      read.shares,
    );
    const swing: ReturnType<typeof prepareHumanArmSwing> | undefined =
      hanging.length === 0
        ? undefined
        : prepareHumanArmSwing(context.body, hanging);
    function fit(t: number): IFitted {
      const point: IAutoMovieVector3 = target(t).position;
      const now: IAutoMovieMotionHumanGaze.IDirectionResult = direction(
        entry,
        point,
      );
      const aimed: IAutoMovieMotionHumanPosture = aim(
        entry,
        point,
        { eyes: 1, head: recruit === "eyes" ? 0 : 1, trunk: 1 },
        {
          pitch: now.pitch,
          yaw: now.yaw + 360 * Math.round((turns.yaw - now.yaw) / 360),
        },
      );
      return {
        time: t,
        posture: swing === undefined ? aimed : swing(aimed),
      };
    }
    // A part's keys: where it reaches the target and where it starts back for
    // a live target, the opening for a frozen one.
    const frozen: IFitted | undefined = live ? undefined : fit(window.start);
    function keyed(ramp: IAutoMovieMotionInfluence): IFitted[] {
      if (frozen !== undefined) return [frozen];
      const reached: number = ramp.start + ramp.rise;
      const back: number = ramp.end - ramp.fall;
      return back > reached ? [fit(reached), fit(back)] : [fit(reached)];
    }
    const eyesKeys: IFitted[] = keyed(eyes);
    const headKeys: IFitted[] = keyed(head);
    const trunkKeys: IFitted[] = keyed(trunk);
    // One joint track per bone over a part's ramps, its angles keyed at the
    // part's keys: replacing those beneath, or added to them as the change
    // the fit made to the entry's.
    function tracks(
      ramp: IAutoMovieMotionInfluence,
      keys: readonly IFitted[],
      bones: readonly AutoMovieHumanoidBone[],
      blend: "replace" | "add",
    ): IAutoMovieMotionHumanPreparedJoint[] {
      const window: IHumanTrackKeys = humanInfluenceKeys(ramp);
      return bones.map(
        (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
          prepareHumanJointTrack({
            ...window,
            bone,
            blend,
            angles: keys.map(
              (key: IFitted): AutoMovieEngineMotionKeyCurve.IVectorKey => {
                const to: readonly [number, number, number] =
                  key.posture.joints[bone] ?? ZERO;
                const from: readonly [number, number, number] =
                  blend === "add" ? (entry.joints[bone] ?? ZERO) : ZERO;
                return {
                  type: "stop",
                  time: key.time,
                  value: {
                    x: to[0] - from[0],
                    y: to[1] - from[1],
                    z: to[2] - from[2],
                  },
                };
              },
            ),
          }),
      );
    }
    const hangsLeft: boolean = hanging.some(
      (side: AutoMovieHumanSide): boolean => side === "left",
    );
    const hangsRight: boolean = hanging.some(
      (side: AutoMovieHumanSide): boolean => side === "right",
    );
    const arms: AutoMovieHumanoidBone[] = [
      ...eyesKeys,
      ...headKeys,
      ...trunkKeys,
    ]
      .flatMap((key: IFitted): AutoMovieHumanoidBone[] =>
        (Object.keys(key.posture.joints) as AutoMovieHumanoidBone[]).filter(
          (bone: AutoMovieHumanoidBone): boolean => {
            const channel: ReturnType<typeof motionHumanChannel> =
              motionHumanChannel(bone);
            return (
              (hangsLeft && channel === "leftArm") ||
              (hangsRight && channel === "rightArm")
            );
          },
        ),
      )
      .filter(
        (bone: AutoMovieHumanoidBone, i: number, all: readonly AutoMovieHumanoidBone[]): boolean =>
          all.indexOf(bone) === i,
      );
    const duration: number = props.phases.end;
    const events: IAutoMovieMotionEvent[] = [
      {
        name: "gazeOn",
        time: Math.min(duration, window.start + eyes.rise),
      },
      {
        name: "settled",
        time: Math.min(
          duration,
          Math.max(
            eyes.start + eyes.rise,
            head.start + head.rise,
            trunk.start + trunk.rise,
          ),
        ),
      },
    ];
    return prepareHumanPart({
      tracks: [
        ...(turnsTrunk
          ? tracks(trunk, trunkKeys, ["spine", "chest"], "add")
          : []),
        ...tracks(trunk, trunkKeys, arms, "replace"),
        ...(recruit === "eyes"
          ? []
          : tracks(head, headKeys, ["neck", "head"], "replace")),
        ...tracks(eyes, eyesKeys, ["leftEye", "rightEye"], "replace"),
      ],
      events,
      defaults: read.uses,
      variations: quiet.variations,
    });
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
   * `roll` is in degrees, positive toward the performer's left shoulder. It
   * adds to the entry pose and any earlier look. Choose a number or a range
   * whose full bounds keep that combined pose within the rig's cervical
   * limits. For a free tilt, pass a measured range in degrees to choose the
   * roll by proficiency and optional seeded scatter. The variation owner
   * reads it once, before pose sampling. A number fixes the added roll for
   * every actor.
   *
   * The part is the neck's and the head's added angles
   * (`AutoMovieMotionHumanPose.add`), so it adds to a look's aim; the window's
   * influence weighs the roll. It claims no channel, reads no defaults and
   * emits no events. A range contributes one variation report with its key
   * and chosen roll.
   *
   * @param context The occurrence's proficiency and variation streams.
   * @param props The phases, the window and the roll.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as the phases' influence
   *   refuses its window: on `to` when it does not follow `from`, on `rise` or
   *   `fall` when the ramps exceed the window, on `peak` outside 0 to 1 (fix:
   *   close the window after it opens, with ramps that fit and a peak from 0 to
   *   1).
   */
  export function tilt<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanLook.ITilt<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const roll: number | IAutoMovieMotionHumanVariation.IQuantified =
      typeof props.roll === "number"
        ? props.roll
        : AutoMovieMotionHumanVariation.quantity(context, { range: props.roll });
    // The side bend is about each cervical joint's +Z, negative toward the
    // performer's left (`AutoMovieEngineHumanoidJointAxes`), so a roll to the
    // left is a negative abduction.
    const degrees: number = typeof roll === "number" ? roll : roll.value;
    const added: IAutoMovieMotionHumanJoints.Angles = prepareHumanHeadShare(1)(
      props.toward === "right" ? degrees : -degrees,
    );
    const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanPose.add(
      context,
      { ...props, angles: { neck: added.neck!, head: added.head! } },
    );
    return {
      ...part,
      variations: typeof roll === "number" ? [] : [roll.use],
    };
  }

  /**
   * Points a bone's axis, or a held prop's, at a target over a window: a
   * pointing finger, the head's line, a raised torch or muzzle.
   *
   * Use it when an axis must point somewhere and nothing else about the limb
   * is stated: an arm pointing at a distant thing, a torch swung onto a noise.
   * For where a performer looks use `at`, which splits the turn over the eyes,
   * the head and the trunk by their measured shares; for a hand that must
   * arrive at a point use `AutoMovieMotionHumanReach.arm`.
   *
   * The chain of joints from `root` to the bone that carries the axis (the
   * named bone, or the hand that holds the prop as the act begins) turns by the
   * engine's chain aim (`AutoMovieEngineMotionChain.prepareAim`, after Godot's
   * `AimModifier3D` and Unity Animation Rigging's Multi-Aim): each pass shares
   * the remaining turn over the joints by their swing reach, each joint held
   * within its range, so a long chain turns mostly where it is free. A held
   * prop's axis is read in the site's frame through the prop's grip on the
   * hand at the window's opening, so the aim turns the hand with the prop in
   * it. The chain is solved once per key, where the window reaches its full
   * weight and where it starts back, each from the posture the act was
   * entered in, so the result depends on nothing but that posture and the
   * target. A `live` target, the default, is read at each key; a `frozen` one
   * once, at the window's opening. An axis that points straight away from the target turns about
   * the world's up, or about the body's left when the axis itself is vertical.
   * A limb whose goal the chain crosses is held at its fitted angles instead.
   *
   * The part is one joint track per chain bone, its keyed angles replacing
   * those beneath; the window's influence weighs them, so the axis leaves and
   * returns to the posture before it. It reports the default `contact.turn`
   * it judges the aim by and emits no events. Skill and seed change nothing
   * here.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the effector and its axis, the
   *   chain's root, the target, the tracking and the reaction delay.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `root` when the
   *   carrying bone does not descend from it (fix: name the carrying bone or
   *   one of its ancestors); `affordance` on `effector.prop` when no hand holds
   *   the prop as the act begins, and on `effector.site` for a site the prop
   *   does not have (fix: take hold of the prop in an earlier action, or name a
   *   site it has); `parameter`, as the phases' influence refuses its window;
   *   `reach` on `target` when, at the window's full weight, no turn of the
   *   chain within its ranges points the axis within the `contact.turn`
   *   default of the target, with `value` the miss in degrees (fix: start the
   *   chain from a joint nearer the trunk, or turn the body toward the target
   *   first).
   */
  export function aim<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanLook.IAim<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const influence: IAutoMovieMotionInfluence = props.phases.influence(props);
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const carrier: AutoMovieHumanoidBone =
      props.effector.type === "bone"
        ? props.effector.bone
        : holdingSide(context, props.effector.prop) === "left"
          ? "leftHand"
          : "rightHand";
    const bones: AutoMovieHumanoidBone[] | null = humanChainBetween(
      body,
      props.root,
      carrier,
    );
    if (bones === null)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "root",
        value: props.root,
        reason: `${carrier} does not descend from ${props.root}, so no chain from it turns the axis`,
        fix: `name ${carrier} or one of its ancestors as the root`,
      });
    const chain: IHumanChainPrepared = prepareHumanChain(body, bones);
    const tolerance: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "contact.turn" });
    const live: boolean = (props.track ?? "live") === "live";
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    // A held prop's site, in the carrying hand's frame: read once, at the
    // window's opening, on the posture the act was entered in.
    const offset: IAutoMovieRigidTransform | undefined =
      props.effector.type === "held"
        ? prepareHeldSite(context, chain, props.effector, entry)(
            influence.start,
          )
        : undefined;
    const full: number = influence.start + influence.rise;
    const back: number = influence.end - influence.fall;
    const times: number[] = back > full ? [full, back] : [full];
    const placed: IHumanChainPlaced = prepareHumanChainPlace(body, chain)(
      entry,
    );
    const write: ReturnType<typeof prepareHumanChainWrite> =
      prepareHumanChainWrite(body, chain);
    const tip: IAutoMovieRigidTransform = placed.frames.at(-1)!;
    const local: IAutoMovieRigidTransform = offset ?? IDENTITY_FRAME;
    const world: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(tip.rotation, local.rotation),
      props.axis,
    );
    // A vertical axis turns about the body's left instead of the up.
    const up: IAutoMovieVector3 =
      Math.abs(world.y) > VERTICAL
        ? AutoMovieEngineQuaternion.rotateVector(
            humanPostureHeading(entry),
            LEFT,
          )
        : UP;
    const target: (t: number) => IAutoMovieRigidTransform =
      AutoMovieMotionHumanFrame.prepareAt(context, {
        target: props.target,
        delay: props.delay,
      });
    // The chain solved once per key on the entry posture, refused where the
    // axis cannot come within the tolerance of the target.
    const turning: ReturnType<typeof AutoMovieEngineMotionChain.prepareAim> =
      AutoMovieEngineMotionChain.prepareAim({
        chain: chain.links,
        axis: props.axis,
        ...(offset === undefined ? {} : { offset }),
        solver: {
          iterations: AutoMovieEngineMotionChain.AIM_ITERATIONS,
          tolerance: AutoMovieEngineMotionChain.AIM_TOLERANCE,
        },
      });
    const fitted: IFitted[] = times.map(
      (time: number): IFitted => {
        const result: IAutoMovieMotionChain.IAimResult = turning({
          base: placed.base,
          parent: placed.parent,
          target: target(live ? time : influence.start).position,
          up,
        });
        if (result.residual > tolerance.value)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "target",
            value: result.residual,
            reason: `at ${time.toFixed(3)} s the chain from ${props.root} turns the axis no nearer than ${result.residual.toFixed(1)} degrees of the target`,
            fix: "start the chain from a joint nearer the trunk, or turn the body toward the target first",
          });
        return {
          time,
          posture: write(entry, placed, result.rotations),
        };
      },
    );
    const window: IHumanTrackKeys = humanInfluenceKeys(influence);
    // A live target is followed at every sample: each bone takes an even share
    // of the turn that remains to it, the last one all of it.
    if (live)
      return prepareHumanPart({
        tracks: [
          prepareHumanAimTrack({
            ...window,
            input: `look.aim.${JSON.stringify(props.target)}`,
            bones,
            weights: bones.map(
              (_bone: AutoMovieHumanoidBone, i: number): number =>
                1 / (bones.length - i),
            ),
            axis: AutoMovieEngineQuaternion.rotateVector(
              offset?.rotation ?? IDENTITY_FRAME.rotation,
              props.axis,
            ),
            ...(offset === undefined ? {} : { point: offset.position }),
          }),
        ],
        inputs: [
          {
            name: `look.aim.${JSON.stringify(props.target)}`,
            target: props.target,
            ...(props.delay === undefined ? {} : { delay: props.delay }),
          },
        ],
        defaults: [tolerance.use],
      });
    return prepareHumanPart({
      tracks: bones.map(
        (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
          prepareHumanJointTrack({
            ...window,
            bone,
            blend: "replace",
            angles: fitted.map(
              (key: IFitted): AutoMovieEngineMotionKeyCurve.IVectorKey => {
                const angles: readonly [number, number, number] =
                  key.posture.joints[bone] ?? ZERO;
                return {
                  type: "stop",
                  time: key.time,
                  value: { x: angles[0], y: angles[1], z: angles[2] },
                };
              },
            ),
          }),
      ),
      defaults: [tolerance.use],
    });
  }

  /**
   * Plans a conversation's seeded glances: gaze layers that alternate looks at
   * the partner's face and looks away, more on the face while listening than
   * while speaking.
   *
   * Use it for the gaze of a person in a conversation, then hand the layers to
   * the performance's gaze. Use `at` for one look at a fixed target.
   *
   * Each turn starts on the partner's face, as a speaker looks up at a turn's
   * end (Kendon 1967). Dwells on and away are exponential draws, so glances
   * form a Poisson process, with the study's means: speaking 1.82 s on the face
   * and 0.83 s away, listening 3.89 s and 0.29 s (Acarturk et al. 2021, J Eye
   * Mov Res 14(1):1, Table 3). A speaker looks away right 39 %, left 19 %, down
   * 20 %, diagonally 19 % and up 3 % (Table 5); a listener diagonally down. A
   * look away turns the eyes by the defaults' `gaze.eyeShare` to a point at
   * the partner's distance, so the head stays put.
   *
   * Variation: the seed draws the dwells and directions from `random`; a turn
   * with an `anchor` draws from its own keyed stream, so editing another turn
   * leaves it unchanged. The same seed gives the same layers.
   *
   * @param props The participant, the turns, each turn's partner, the stream,
   *   the eye height and whether the last glance releases.
   * @returns The gaze layers, in time order.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `turns.start` below
   *   zero, `turns.end` outside the finite seconds after the turn's start, or
   *   `turns.anchor` for an empty or repeated anchor.
   */
  export function glances(
    props: IAutoMovieMotionHumanLook.IGlances,
  ): IAutoMovieMotionHumanGaze.ILayer[] {
    return planGlances({
      ...props,
      partner: (turn: IAutoMovieMotionHumanConversation.ITurn): string => {
        AutoMovieMotionHumanRefusal.Bound.least(
          "turns.start",
          turn.start,
          0,
          "s",
        );
        return props.partner(turn);
      },
    });
  }

  /**
   * Plans group glances toward each turn's speaker or addressee.
   *
   * The speaker looks at the authored addressee. Other participants look at
   * the speaker. Each turn uses the seeded cadence of {@link glances} and
   * releases its last glance at the turn's end.
   *
   * @param props The participant, group roster, ordered spans, stream and eye height.
   * @returns Time-ordered gaze requests on the film clock.
   * @throws {AutoMovieMotionHumanRefusal} `participant` when the viewer,
   *   speaker or addressee is outside the roster. `parameter` for an empty
   *   or repeated participant id, a self-addressed turn, a nonpositive eye
   *   height, an unordered or overlapping turn, an invalid end or anchor.
   */
  export function groupGlances(
    props: IAutoMovieMotionHumanConversation.IGroupGaze,
  ): IAutoMovieMotionHumanGaze.ILayer[] {
    return planGroupGlances(props);
  }

  /**
   * Measures the share of a window in which gaze layers look at a person.
   *
   * Use it to check a conversation's attention, such as how much of a turn a
   * listener spends on the speaker's face; it plans nothing. A layer lasts
   * until its own end or the next layer's start, whichever comes first. It
   * measures the authored attention before blending. Skill and seed change
   * nothing.
   *
   * @param props The layers and the window.
   * @returns The share, in [0, 1].
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a nonfinite `start`
   *   or an `end` outside the finite seconds after `start`.
   */
  export function share(props: IAutoMovieMotionHumanLook.IShare): number {
    AutoMovieMotionHumanRefusal.Bound.within(
      "start",
      props.start,
      -Infinity,
      Infinity,
      "s",
      "both",
    );
    AutoMovieMotionHumanRefusal.Bound.within(
      "end",
      props.end,
      props.start,
      Infinity,
      "s",
      "both",
    );
    const layers: readonly IAutoMovieMotionHumanGaze.ILayer[] = props.layers;
    function start(index: number): number {
      return layers[index]!.start;
    }
    // The last layer at or before the window's start may still hold there,
    // including when another shares its start.
    const first: number = Math.max(
      0,
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        layers.length,
        start,
      )(props.start) - 1,
    );
    const after: number = AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      layers.length,
      start,
    )(props.end);
    let looked: number = 0;
    for (let i: number = first; i < after; ++i) {
      const layer: IAutoMovieMotionHumanGaze.ILayer = layers[i]!;
      if (layer.target.kind !== "person") continue;
      const end: number = Math.min(
        props.end,
        layer.end ?? props.end,
        layers[i + 1]?.start ?? props.end,
      );
      looked += Math.max(0, end - Math.max(props.start, layer.start));
    }
    return looked / (props.end - props.start);
  }
}

/*
 * The world's up, the turn axis of an aim straight away from its target.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The body's left in its own frame, the turn axis when the aimed axis is
 * vertical.
 */
const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/*
 * The vertical component above which an aimed axis is taken as vertical, so
 * the world's up would lie along it: the cosine of about 8 degrees.
 */
const VERTICAL: number = 0.99;

/*
 * The frame that changes nothing.
 */
const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/*
 * The hand that holds a prop as the act begins, refused when none does.
 */
function holdingSide(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): AutoMovieHumanSide {
  if (context.entry.holds.left === prop) return "left";
  if (context.entry.holds.right === prop) return "right";
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "effector.prop",
    value: prop,
    reason: `no hand holds ${prop} as the action begins`,
    fix: "take hold of the prop in an earlier action, or aim a bone",
  });
}

/*
 * A held prop's site (its origin when none is named) in the carrying hand's
 * frame at a second: the prop's grip on the hand (`AutoMovieMotionHumanFrame`'s
 * held frame) composed with the site's frame in the prop's.
 */
function prepareHeldSite(
  context: IAutoMovieMotionHumanActionContext,
  chain: IHumanChainPrepared,
  effector: IAutoMovieMotionHumanEffectorHeld,
  posture: IAutoMovieMotionHumanPosture,
): (t: number) => IAutoMovieRigidTransform {
  const hand: IAutoMovieRigidTransform = prepareHumanChainPlace(
    context.body,
    chain,
  )(posture).frames.at(-1)!;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(effector.prop);
  const siteAt: ((t: number) => IAutoMovieRigidTransform) | undefined =
    effector.site === undefined
      ? undefined
      : reader.prepareSite?.(effector.site);
  const prop: IHumanFrameReader = prepareHumanFrame(context, {
    type: "held",
    prop: effector.prop,
  })((): IAutoMovieMotionHumanPosture => posture);
  return (t: number): IAutoMovieRigidTransform => {
    const film: number = context.offset + t;
    const held: IAutoMovieRigidTransform = prop.at(t);
    if (effector.site === undefined) return relative(hand, held);
    const site: IAutoMovieRigidTransform | undefined = siteAt?.(film);
    if (site === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "effector.site",
        value: effector.site,
        reason: `${effector.prop} has no site ${effector.site}`,
        fix: "name a site the prop has, or aim its origin",
      });
    return relative(hand, compose(held, relative(reader.frame(film), site)));
  };
}

/*
 * `frame` expressed in `base`: `base⁻¹ · frame`.
 */
function relative(
  base: IAutoMovieRigidTransform,
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    base.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(frame.position, base.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
    ),
  };
}

/*
 * `local` carried by `base`: `base · local`.
 */
function compose(
  base: IAutoMovieRigidTransform,
  local: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieEngineVector3.add(
      base.position,
      AutoMovieEngineQuaternion.rotateVector(base.rotation, local.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(base.rotation, local.rotation),
    ),
  };
}

/*
 * The angles of a bone the posture holds none for.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];

/*
 * A key of a look: its second and the posture fitted there.
 */
interface IFitted {
  time: number;
  posture: IAutoMovieMotionHumanPosture;
}

/*
 * A gaze shift as the owner plans it: its measure and its split.
 */
interface IShift {
  measured: IAutoMovieMotionHumanLook.IMeasured;
  split: IAutoMovieMotionHumanGaze.ISplit;
}

/*
 * A look's window after its quiet eye, with the reading that set it.
 */
interface IQuieted {
  window: IAutoMovieMotionInfluence;
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/*
 * The window of a look with a quiet eye: opened early enough that the eyes,
 * turning for `eyes` seconds, rest on the target the performer's quiet-eye
 * duration (`AutoMovieMotionHumanVariation.anticipation`) before the aimed
 * movement opens, and closed no sooner than its fall after the decisive
 * instant; never before the act's start nor past its end, and never later or
 * shorter than the window as given. Without a quiet eye the window is as
 * given and nothing is read.
 */
function quieted<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanLook.IAt<Instant>,
  window: IAutoMovieMotionInfluence,
  eyes: number,
): IQuieted {
  if (props.quiet === undefined) return { window, variations: [] };
  const lead: IAutoMovieMotionHumanVariation.IAnticipated =
    AutoMovieMotionHumanVariation.anticipation(context, {});
  const on: number = props.phases.time(props.quiet.opens) - lead.gaze;
  const start: number = Math.max(0, Math.min(window.start, on - eyes));
  const end: number = Math.min(
    props.phases.end,
    Math.max(window.end, props.phases.time(props.quiet.decisive) + window.fall),
  );
  return {
    window: { ...window, start: start, end: end },
    // The quiet eye's reading, which `anticipation` lists after the posture's.
    variations: lead.uses.slice(1, 2),
  };
}

/*
 * The gaze defaults a look reads: the split's shares, the timing and the cued
 * lag.
 */
interface IGaze {
  shares: IHumanGazeShares;
  timing: IHumanGazeTiming;
  lag: number;
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
}

/*
 * The gaze defaults a look with this recruit and cue uses, their uses
 * recorded: the eyes' share and the timing always; the head's shares when the
 * head may join; the trunk's yaw and its spine split when the trunk may join;
 * the lag of the head after the eyes for a cued look. A share no recruited
 * part uses is 0 and unreported.
 */
function gaze(
  context: IAutoMovieMotionHumanActionContext,
  recruit: IAutoMovieMotionHumanGaze.Recruit,
  cued: boolean,
): IGaze {
  function read(
    key: IAutoMovieMotionHumanDefault.Key,
    used: boolean,
  ): IAutoMovieMotionHumanDefault.INumbered | undefined {
    return used
      ? AutoMovieMotionHumanDefaults.number(context, { key })
      : undefined;
  }
  const head: boolean = recruit !== "eyes";
  const trunk: boolean = recruit === "auto" || recruit === "trunk";
  const eyeShare = read("gaze.eyeShare", true);
  const headShare = read("gaze.headShare", head);
  const headDown = read("gaze.headDown", head);
  const headUp = read("gaze.headUp", head);
  const trunkYaw = read("gaze.trunkYaw", trunk);
  const thoracic = read("trunk.twist.thoracic", trunk);
  const lumbar = read("trunk.twist.lumbar", trunk);
  const saccadeBase = read("gaze.saccadeBase", true);
  const saccadeRate = read("gaze.saccadeRate", true);
  const turnBase = read("gaze.turnBase", true);
  const turnRate = read("gaze.turnRate", true);
  const cuedLag = read("gaze.cuedLag", cued && head);
  return {
    shares: {
      eyes: eyeShare!.value,
      head: headShare?.value ?? 0,
      down: headDown?.value ?? 0,
      up: headUp?.value ?? 0,
      trunk: trunkYaw?.value ?? 0,
      thoracic: thoracic?.value ?? 0,
      lumbar: lumbar?.value ?? 0,
    },
    timing: {
      saccadeBase: saccadeBase!.value,
      saccadeRate: saccadeRate!.value,
      turnBase: turnBase!.value,
      turnRate: turnRate!.value,
    },
    lag: cuedLag?.value ?? 0,
    uses: [
      eyeShare,
      headShare,
      headDown,
      headUp,
      trunkYaw,
      thoracic,
      lumbar,
      saccadeBase,
      saccadeRate,
      turnBase,
      turnRate,
      cuedLag,
    ].flatMap(
      (
        numbered: IAutoMovieMotionHumanDefault.INumbered | undefined,
      ): IAutoMovieMotionHumanDefault.IUse[] =>
        numbered === undefined ? [] : [numbered.use],
    ),
  };
}

/*
 * A gaze shift's direction, split and turn times on a posture.
 */
function prepareShift(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanLook.IMeasure, "target" | "recruit">,
  read: IGaze,
): (t: number, posture?: IAutoMovieMotionHumanPosture) => IShift {
  const split: IHumanGazeShares = read.shares;
  const recruit: IAutoMovieMotionHumanGaze.Recruit = props.recruit ?? "auto";
  const target: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target });
  const directed: ReturnType<typeof prepareHumanGazeDirection> =
    prepareHumanGazeDirection(context.body);
  const splitted: ReturnType<typeof prepareSplitHumanGaze> =
    prepareSplitHumanGaze(recruit, split);
  const saccade: ReturnType<typeof prepareHumanGazeSaccade> =
    prepareHumanGazeSaccade(read.timing);
  const turn: ReturnType<typeof prepareHumanGazeTurn> = prepareHumanGazeTurn(
    read.timing,
  );
  return (
    t: number,
    posture: IAutoMovieMotionHumanPosture = context.entry.posture,
  ): IShift => {
    const direction: IAutoMovieMotionHumanGaze.IDirectionResult = directed(
      posture,
      target(t).position,
    );
    const parts: IAutoMovieMotionHumanGaze.ISplit = splitted(
      direction.yaw,
      direction.pitch,
    );
    return {
      measured: {
        yaw: direction.yaw,
        pitch: direction.pitch,
        // The eye's own saccade saturates near twice its share in head-free
        // gaze shifts, the head carrying the rest (Freedman and Sparks 1997).
        eyes: saccade(
          Math.min(Math.hypot(direction.yaw, direction.pitch), 2 * split.eyes),
        ),
        head: turn(Math.hypot(parts.head.yaw, parts.head.pitch)),
        trunk: turn(parts.trunk),
      },
      split: parts,
    };
  };
}
