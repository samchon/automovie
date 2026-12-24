import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieMotionHumanScheduledInstant } from "./AutoMovieMotionHumanScheduledInstant";

/**
 * A short pattern of joint angles added over whatever a body does, such as a
 * laugh or a shiver. Several pulses add. It starts and ends at rest.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPulses {
  /** What it shows, for its findings and its seed. */
  readonly name: string;

  /** When it starts: a film second, or an instant of an action or a cue track. */
  readonly time: AutoMovieMotionHumanScheduledInstant;

  /**
   * How long it lasts, seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly duration: number;

  /** The factor of every angle, as authored at 1. */
  readonly amplitude: number;

  /** The key of its irregular beats; its name and start when absent. */
  readonly seed?: string;

  /** Its pulses. */
  readonly pulses: readonly IAutoMovieMotionHumanPulses.IPulse[];
}

/** The pulses of a display. */
export namespace IAutoMovieMotionHumanPulses {
  /** One value over the display, and the angles it scales. */
  export interface IPulse {
    /** The bones and their angles at a value of 1. */
    readonly angles: readonly IBone[];

    /** How the value runs. */
    readonly pattern: IKeys | ITrain;
  }

  /** One bone's clinical angles, degrees. */
  export interface IBone {
    /** The bone. */
    readonly bone: AutoMovieHumanoidBone;

    /** Its angle about the first clinical axis. */
    readonly x?: number;

    /** Its angle about the second clinical axis. */
    readonly y?: number;

    /** Its angle about the third clinical axis. */
    readonly z?: number;
  }

  /** A value that rests at each of its keys, in time order. */
  export interface IKeys {
    /** The variant's tag. */
    readonly type: "keys";

    /** The keys. */
    readonly keys: readonly IKey[];
  }

  /** A value at `share` of the duration plus `seconds`, from the start. */
  export interface IKey {
    /**
     * The share of the duration; 0 when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly share?: number;

    /** Seconds after that share; 0 when absent. */
    readonly seconds?: number;

    /** The value. */
    readonly value: number;
  }

  /**
   * A beat repeated while a whole one fits. A beat that starts before the last
   * one has finished goes on from where that one stands.
   */
  export interface ITrain {
    /** The variant's tag. */
    readonly type: "train";

    /**
     * Seconds from one beat's start to the next.
     *
     * @exclusiveMinimum 0
     */
    readonly interval: number;

    /**
     * One beat's keys, in time order from its start. A beat that does not end
     * at 0 returns there by the end of its interval.
     */
    readonly beat: readonly IBeatKey[];

    /** When the first beat starts, as a share of the interval; 0 when absent. */
    readonly first?: number;

    /**
     * How far a seeded draw moves each interval, as a share of it; 0 when
     * absent.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    readonly spread?: number;

    /** Each beat's factor, and so how many there are; equal beats when absent. */
    readonly sizes?: readonly number[];

    /** The shares of the duration over which the beats grow and fade. */
    readonly envelope?: IEnvelope;

    /**
     * Beats that come closer together as the display grows: the interval is
     * divided by the amplitude, held within this range.
     */
    readonly quickens?: IRange;
  }

  /** A value some seconds into a beat. */
  export interface IBeatKey {
    /**
     * Seconds from the beat's start.
     *
     * @minimum 0
     */
    readonly seconds: number;

    /** The value. */
    readonly value: number;
  }

  /** The shares of a display over which it grows and fades. */
  export interface IEnvelope {
    /**
     * The share it grows over.
     *
     * @exclusiveMinimum 0
     */
    readonly rise: number;

    /**
     * The share it fades over.
     *
     * @exclusiveMinimum 0
     */
    readonly fall: number;
  }

  /** The amplitudes that change a train's interval. */
  export interface IRange {
    /**
     * The least.
     *
     * @exclusiveMinimum 0
     */
    readonly minimum: number;

    /** The greatest. */
    readonly maximum: number;
  }
}
