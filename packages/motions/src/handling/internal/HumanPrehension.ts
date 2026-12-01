import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPrehension,
  IAutoMovieMotionHumanSkill,
  IAutoMovieQuaternion,
  IAutoMovieRandom,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HUMAN_TIMING_AMPLITUDE } from "../../compose/internal/HUMAN_TIMING_AMPLITUDE";
import { HUMAN_TIMING_INTERCEPT } from "../../compose/internal/HUMAN_TIMING_INTERCEPT";
import { HUMAN_TIMING_SHORTEST } from "../../compose/internal/HUMAN_TIMING_SHORTEST";
import { HUMAN_TIMING_WIDTH } from "../../compose/internal/HUMAN_TIMING_WIDTH";
import { humanTimingAimed } from "../../compose/internal/humanTimingAimed";

/*
 * Reach to grasp as two coupled components, the model of prehension since
 * Jeannerod (1981, 1984): the transport carries the hand to the object and the
 * grasp shapes the hand, opening it to a peak aperture during the transport and
 * closing it on the object as the transport ends. Every number here belongs to
 * the reaching and grasping family; none is borrowed from striking or
 * locomotion.
 *
 * - Movement time. McIntosh, Mon-Williams and Tresilian (2018, J. Exp. Psychol.
 *   Hum. Percept. Perform. 44:1022, table 1) found reach-to-grasp time poorly
 *   fitted by Fitts' law and well fitted by a two-factor model, `MT = a + b lg
 *   A + c W` for the grasped width, with the group fit a = -306.07 ms, b =
 *   297.27 ms per decade of amplitude A in millimetres and c = 0.65 ms per
 *   millimetre of width W (r^2 = 0.97). Amplitudes below the study's shortest
 *   (170 mm) take its value, since the fit is not valid there; skill varies the
 *   duration through the cross-task timing variability (`HumanSkill.jitter`),
 *   no study of reaching speed by proficiency having been located.
 * - Peak aperture. It scales with the object's width with a slope of about 0.8
 *   (Smeets and Brenner 1999, Motor Control 3:237, as cited by Utz et al.
 *   2015); the intercept, 25 mm, is provisional (the full regression was not
 *   reachable): it keeps the peak 5 mm above the widest graspable object, about
 *   100 mm (McIntosh et al. 2018's hypothetical maximum grip).
 * - Peak timing. Aperture peaks at 60 to 70 % of the transport (Jeannerod 1984,
 *   J. Mot. Behav. 16:235); a seeded draw places it inside that band.
 *
 * The transport path superposes two minimum-jerk units (Flash and Hogan 1985;
 * Flash and Henis 1991): the first carries the wrist from where it is to an
 * approach point set back from the grasp along the object's approach axis, the
 * second, overlapping its end, carries it the last stretch along that axis onto
 * the grasp, so the hand arrives moving along the approach and never through
 * the object, as the deceleration phase of a reach to grasp is the longer one
 * (McIntosh 2018, time after peak speed). Both units end at rest, so the wrist
 * stops exactly on the grasp with zero velocity and acceleration. The hand
 * turns to its grasp rotation on a minimum-jerk slerp finished by the second
 * unit's start, so it is oriented before the final approach.
 */
export namespace HumanPrehension {
  /*
   * McIntosh et al. 2018 two-factor intercept, seconds.
   */
  export const INTERCEPT: number = HUMAN_TIMING_INTERCEPT;

  /*
   * McIntosh et al. 2018 amplitude slope, seconds per decade of millimetres.
   */
  export const AMPLITUDE: number = HUMAN_TIMING_AMPLITUDE;

  /*
   * McIntosh et al. 2018 width slope, seconds per metre (0.65 ms per mm).
   */
  export const WIDTH: number = HUMAN_TIMING_WIDTH;

  /*
   * The shortest amplitude the fit was measured at, metres.
   */
  export const SHORTEST: number = HUMAN_TIMING_SHORTEST;

  /*
   * Peak wrist speed while an object is carried in the hand, metres per second;
   * provisional. McIntosh's fit times a fast unloaded reach, and no absolute
   * transport time of a giver's loaded arm was located (Kopnarski 2023 reviews
   * none), so the loaded transports are capped at a moderate peak instead.
   */
  export const CARRY_PEAK: number = 1.0;

  /*
   * Peak-aperture slope on the object's width (Smeets and Brenner 1999).
   */
  export const APERTURE_SLOPE: number = 0.8;

  /*
   * Peak-aperture intercept, metres; provisional.
   */
  export const APERTURE_INTERCEPT: number = 0.025;

  /*
   * The shares of the transport at which the first unit ends and the approach
   * unit starts (provisional: no located study gives the split of a two-unit
   * reach to grasp; the overlap of 0.3 of the transport keeps the approach unit
   * the longer one, 0.55 of the transport, as a reach to grasp's deceleration
   * phase is, McIntosh et al. 2018). The hand's turn also finishes by `start`.
   */
  export const APPROACH: Readonly<IAPPROACHItem> = {
    end: 0.75,
    start: 0.45,
  };

  /*
   * A reach-to-grasp transport time, seconds, with the performer's timing
   * variability.
   * Parameter skill: The performer's skill.
   * Parameter random: The action's draw stream for the duration.
   * Parameter distance: Wrist travel, metres.
   * Parameter width: Grasped width, metres; 0 for a touch.
   * Returns: Seconds; positive.
   */
  export function duration(
    skill: IAutoMovieMotionHumanSkill,
    random: IAutoMovieRandom,
    distance: number,
    width: number,
  ): number {
    return HumanSkill.jitter(skill, random, nominal(distance, width));
  }

  /*
   * The two-factor movement time without variability.
   * Parameter distance: Wrist travel, metres.
   * Parameter width: Grasped width, metres.
   * Returns: Seconds.
   */
  export function nominal(distance: number, width: number): number {
    return humanTimingAimed(distance, width);
  }

  /*
   * The time of a direct transport with an object in the hand, seconds: the
   * reach time, lengthened until the minimum-jerk peak speed (1.875 times the
   * mean) stays at or under CARRY_PEAK.
   * Parameter distance: Wrist travel, metres.
   * Returns: Seconds.
   */
  export function carry(distance: number): number {
    return Math.max(nominal(distance, 0), (1.875 * distance) / CARRY_PEAK);
  }

  /*
   * The peak grip aperture for an object width, metres.
   * Parameter width: The object's width across the grip, metres.
   * Parameter margin: The safety margin over the slope's share of the width,
   * metres; `APERTURE_INTERCEPT` when absent.
   * Returns: The aperture.
   */
  export function aperture(
    width: number,
    margin: number = APERTURE_INTERCEPT,
  ): number {
    return APERTURE_SLOPE * width + margin;
  }

  /*
   * Where in the transport the aperture peaks: a seeded share in Jeannerod's 60
   * to 70 % band.
   * Parameter random: The draw stream.
   * Returns: The share.
   */
  export function peak(random: IAutoMovieRandom): number {
    return 0.6 + 0.1 * random.float(0);
  }

  /*
   * Plan a transport.
   * Parameter from: The wrist's start, metres.
   * Parameter to: The wrist's grasp point, metres.
   * Parameter approach: The unit direction the hand arrives along (into the
   * object).
   * Parameter setback: How far back along the approach the first unit ends, metres;
   * 0 for a direct reach.
   * Parameter rotation: The hand's world rotation at the start and at the grasp.
   * Parameter seconds: The transport's duration.
   * Returns: The transport.
   * When duration is not positive.
   */
  export function transport(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    approach: IAutoMovieVector3,
    setback: number,
    rotation: IAutoMovieMotionHumanPrehension.ITransportRotation,
    seconds: number,
  ): IAutoMovieMotionHumanPrehension.ITransport {
    if (seconds <= 0) throw new Error("A transport lasts a positive time");
    const via: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      to,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.normalize(approach),
        setback,
      ),
    );
    // A direct reach has no approach stretch: one unit spans the whole time,
    // so its peak speed is the minimum-jerk 1.875 times the mean and not the
    // first unit's share squeezed into three quarters of it.
    const units: IAutoMovieSuperposeMinimumJerk.IUnit[] =
      setback === 0
        ? [
            {
              displacement: AutoMovieEngineVector3.subtract(to, from),
              start: 0,
              duration: seconds,
            },
          ]
        : [
            {
              displacement: AutoMovieEngineVector3.subtract(via, from),
              start: 0,
              duration: APPROACH.end * seconds,
            },
            {
              displacement: AutoMovieEngineVector3.subtract(to, via),
              start: APPROACH.start * seconds,
              duration: (1 - APPROACH.start) * seconds,
            },
          ];
    // The hand is oriented by the time the approach unit starts; a direct
    // reach has no approach unit, so its turn spans the whole transport, as
    // its one position unit does.
    const turning: number = setback === 0 ? seconds : APPROACH.start * seconds;
    return {
      duration: seconds,
      wrist: (t: number): IAutoMovieVector3 =>
        AutoMovieEngineMotionTrajectory.superposeMinimumJerkPosition(
          from,
          units,
          Math.min(seconds, Math.max(0, t)),
        ),
      turn: (t: number): IAutoMovieQuaternion =>
        AutoMovieEngineQuaternion.slerp(
          rotation.from,
          rotation.to,
          AutoMovieEngineMotionSampling.minimumJerkShare(t / turning),
        ),
    };
  }

  /*
   * The finger angles of a grasp at a share of its transport: from the entry
   * shape to the open pre-shape by the peak share, then closing onto the grasp
   * by the end, each phase on a minimum-jerk profile so the digits start and
   * stop smoothly.
   * Parameter shapes: The entry, pre-shape and grasp angles of the hand's digits,
   * clinical degrees.
   * Parameter peak: The share of the peak aperture.
   * Parameter u: The share of the transport, clamped to [0, 1].
   * Returns: The angles.
   */
  export function shape(
    shapes: Readonly<
      Record<
        ShapesEntryItem,
        Partial<
          Record<AutoMovieHumanoidBone, readonly [number, number, number]>
        >
      >
    >,
    peak: number,
    u: number,
  ): Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>> {
    const s: number = Math.min(1, Math.max(0, u));
    const [a, b, w]: [
      ReturnType<typeof shape>,
      ReturnType<typeof shape>,
      number,
    ] =
      s <= peak
        ? [
            shapes.entry,
            shapes.open,
            AutoMovieEngineMotionSampling.minimumJerkShare(s / peak),
          ]
        : [
            shapes.open,
            shapes.closed,
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (s - peak) / (1 - peak),
            ),
          ];
    return prepareHumanShapeBlend(a, b)(w);
  }

  /*
   * The schedule of shape prepared for a plan that samples it at many
   * shares: each phase's blend is prepared on its first use.
   * Parameter shapes: The entry, pre-shape and grasp angles, clinical degrees;
   * unchanged through the plan.
   * Parameter peak: The share of the peak aperture.
   * Returns: The angles at a share of the transport, clamped to [0, 1], fresh
   * tuples.
   */
  export function prepareShape(
    shapes: Parameters<typeof shape>[0],
    peak: number,
  ): (u: number) => ReturnType<typeof shape> {
    const opening: ReturnType<typeof prepareHumanShapeBlend> =
      prepareHumanShapeBlend(shapes.entry, shapes.open);
    const closing: ReturnType<typeof prepareHumanShapeBlend> =
      prepareHumanShapeBlend(shapes.open, shapes.closed);
    return (u: number): ReturnType<typeof shape> => {
      const s: number = Math.min(1, Math.max(0, u));
      const opens: boolean = s <= peak;
      const w: number = opens
        ? AutoMovieEngineMotionSampling.minimumJerkShare(s / peak)
        : AutoMovieEngineMotionSampling.minimumJerkShare(
            (s - peak) / (1 - peak),
          );
      const blend: ReturnType<typeof prepareHumanShapeBlend> = opens
        ? opening
        : closing;
      return blend(w);
    };
  }
}

/*
 * The alternatives of `ShapesEntryItem`'s site.
 */
type ShapesEntryItem = "entry" | "open" | "closed";

/*
 * The record of `IAPPROACHItem`'s site.
 */
type IAPPROACHItem = { end: number; start: number };
