import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Swim whole cycles of a stroke at the water's surface.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartSwim<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "swim";

  /** The stroke, the water, the course and the window. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ISwim<Instant>, "phases"> & {
    /**
     * Degrees the course turns toward the left by its end, from -90 to 90, for
     * a `dogPaddle`; straight when absent.
     *
     * @minimum -90
     * @maximum 90
     */
    readonly turn?: number;
    /**
     * The oscillation of an upright swimmer who stays in place. Treading water
     * has no other source for its movement, so `treadWater` is refused without it.
     */
    readonly rhythm?: IAutoMovieMotionHumanPartSwim.IRhythm;
  };
}
export namespace IAutoMovieMotionHumanPartSwim {
  /** A cycle that repeats and the joints that move in it. */
  export interface IRhythm {
    /** Seconds one cycle takes at the usual pace. */
    readonly period: number;

    /** The joints that move, each named once. */
    readonly joints: readonly IJoint[];
  }

  /** One joint's movement in the cycle. An axis without a signal is left alone. */
  export interface IJoint {
    readonly bone: AutoMovieHumanoidBone;
    readonly flexion?: ISignal;
    readonly abduction?: ISignal;
    readonly twist?: ISignal;
  }

  /** An angle in degrees: a mean and the sines about it. */
  export interface ISignal {
    readonly mean: number;
    readonly waves?: readonly IWave[];
  }

  /** One sine with a whole number of periods in a cycle. */
  export interface IWave {
    /** Periods in one cycle, from 1. */
    readonly beats: number;

    /** Angle at the start of the cycle, radians. */
    readonly phase: number;

    /** Degrees to either side of the mean. */
    readonly amplitude: number;
  }
}
