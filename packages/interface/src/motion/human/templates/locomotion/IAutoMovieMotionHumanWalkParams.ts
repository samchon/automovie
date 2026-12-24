import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanPace } from "../../locomotion/IAutoMovieMotionHumanPace";
import type { IAutoMovieMotionHumanFormation } from "../interaction/IAutoMovieMotionHumanFormation";
import type { IAutoMovieMotionHumanTravelAvoidance } from "./IAutoMovieMotionHumanTravelAvoidance";
import type { IAutoMovieMotionHumanWalkCadence } from "./IAutoMovieMotionHumanWalkCadence";
import type { IAutoMovieMotionHumanWalkFacing } from "./IAutoMovieMotionHumanWalkFacing";
import type { IAutoMovieMotionHumanWalkGait } from "./IAutoMovieMotionHumanWalkGait";

/**
 * The walk's parameters (`IAutoMovieMotionHumanWalkParams`): where it goes and
 * by which way, how it faces, its Effort hooks and manner, a formation slot it
 * keeps, a beat it keeps step to, and a moving support it walks on.
 *
 * A walk yields its head, both arms and both hands to an overlay. A gait
 * entered while moving keeps the pelvis's speed along the new way
 * (`entrySpeed`); every walk ramps from its start and down to a stop at its own
 * `to`, so a short walk takes longer than its distance over the pace's speed,
 * and a `face` turn at the arrival adds the steps of the turn. A turn in place
 * (`to` where the performer stands, with `face`) yaws each foot by about 74
 * degrees a step for a 90 degree turn, 89 for 135 and 95 for 180, over about 2,
 * 2.75 and 3.25 steps (Khobkhun, Hollands and Richards 2022); a planted leg
 * leans at most 20 degrees to the side of its foot.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanWalkParams {
  /** The floor point to stop at, world metres. */
  to: IAutoMovieVector3;

  /** Explicit straight, level steps from rest. Omit to use the gait's step plan. */
  steps?: IAutoMovieMotionHumanWalkParams.ISteps;

  /**
   * The speed. The body's own preferred walk, where a metre costs it least (PMID
   * 21653821), when both pace and steps are absent. No step exceeds 0.75 m.
   */
  pace?: IAutoMovieMotionHumanPace;

  /** Floor points passed in order before `to`, world metres. */
  via?: IAutoMovieVector3[];

  /** Prepare clearance against placed people and floor obstacles when supplied. */
  avoid?: IAutoMovieMotionHumanTravelAvoidance;

  /**
   * The heading at arrival, degrees about +Y (0 faces +Z); the last leg's
   * direction when absent.
   */
  face?: number;

  /**
   * Which way the body faces while it walks, apart from the way it goes: a
   * fixed heading, or toward a floor point (turned by `turn` degrees), so it
   * walks backward, sideways or round while it faces it; along the way when
   * absent.
   */
  facing?: IAutoMovieMotionHumanWalkFacing.IFacing;

  /**
   * Step-length scale, an Effort hook (a hurried or a dragging gait), in [0.6,
   * 1.3]; 1 when absent. It changes the step and the steps a minute inversely
   * and leaves the speed.
   *
   * @minimum 0.6
   * @maximum 1.3
   */
  stride?: number;

  /**
   * Arm-swing scale, an Effort hook, in [0, 2]; 1 when absent. It multiplies
   * the shoulder swing of the gait (`walk.SHOULDER`, 15 degrees either way).
   *
   * @minimum 0
   * @maximum 2
   */
  armSwing?: number;

  /**
   * Elbows held out from the body, shoulder abduction added, degrees in [0,
   * 30]; 0 when absent.
   *
   * @minimum 0
   * @maximum 30
   */
  elbows?: number;

  /**
   * A limp: the leg spared and the share of its stance moved to the other
   * leg, as a painful leg is stood on briefly (the antalgic gait of Perry and
   * Burnfield's Gait Analysis). The share is in (0, 0.2], the most a step's
   * time may stretch. Even steps when absent.
   */
  limp?: IAutoMovieMotionHumanWalkGait.ILimp;

  /**
   * The step width, the feet's side-to-side distance, in hip heights, at
   * least 0 (0 walks the feet on one line); the gait's own 0.1 when absent. An
   * unsteady walker, such as a drunk one, walks wider.
   *
   * @minimum 0
   */
  width?: number;

  /**
   * The multiple of a walk's own step-to-step variation in time the walk
   * keeps, at least 0; 1 when absent. Each step still stays within the most a
   * step's time may stretch. An unsteady walker varies more.
   *
   * @minimum 0
   */
  unevenness?: number;

  /**
   * How the walk is performed (`motionManner`), a preset such as `weary` or
   * `brisk` or a manner of its own: its step factor scales the step with
   * `stride`, its swing factor the arm swing with `armSwing`, and its tempo
   * divides the speed. `pace: 1.5` makes the speed 1.5 times the `pace` gait's
   * (a normal walk at the reference hip: about 2.3 m/s in steps of at most 0.75
   * m, so about 180 steps a minute); `pace: 0.8` makes it 0.8 times. An Effort
   * `time` factor makes the speed `1 / (1 - 0.3 time)` times. Neutral when
   * absent.
   */
  manner?: IAutoMovieMotionManner;

  /**
   * A formation slot to keep (`walkStation.resolve`): the walk goes along the
   * slot's way from its start until the station ends, `to` and `via` read from
   * it, and a gait that draws its own tempo keeps station by speed matching
   * (`walkStation`) while a cadenced one lets its step give. No station when
   * absent.
   */
  station?: IAutoMovieMotionHumanFormation.IStation;

  /**
   * A beat track to keep step to: each heel strike answers a
   * beat, by the walker's drawn asynchrony and phase correction, when the
   * walker locks to it; no beat when absent.
   */
  cadence?: IAutoMovieMotionHumanWalkCadence.ICadence;

  /**
   * A moving support walked on: a wagon's bed, a deck. `to` and `via` are read
   * where the support stood at the walk's start, the walk is planned there and
   * carried by the support's motion, and its feet plant on the prop. The ground
   * when absent.
   */
  on?: IAutoMovieMotionHumanWalkParams.IOn;
}

/** Named shapes of `IAutoMovieMotionHumanWalkParams`. */
export namespace IAutoMovieMotionHumanWalkParams {
  /**
   * Alternate feet along a straight, level route from rest to rest.
   * Divide the positive distance into the fewest equal advances within
   * the length limit. Take one more period to bring the trailing foot
   * level with the leading foot, preserving lateral spacing.
   *
   * Start each period in double support. Swing during its final share
   * and plant at its end, including the final closing contact.
   * Refuse competing pace, stride, station, cadence, Froude number, swing,
   * hip-relative lift, unevenness or limp settings.
   */
  export interface ISteps {
    /** First foot to move. */
    lead: AutoMovieHumanSide;

    /**
     * Maximum forward advance per step in metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * Seconds per step. One complete stride takes two periods.
     *
     * @exclusiveMinimum 0
     */
    period: number;

    /**
     * Swing duration as a fraction of one step period.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    swing: number;

    /**
     * Peak ankle rise above its planted height in metres.
     *
     * @exclusiveMinimum 0
     */
    lift: number;
  }

  /** The `on` of `IAutoMovieMotionHumanWalkParams`. */
  export interface IOn {
    /** Scene subject id of the prop on which the performer walks. */
    prop: string;
  }
}
