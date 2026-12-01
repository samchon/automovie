import type { IAutoMovieMotionFrameSample } from "./IAutoMovieMotionFrameSample";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanPrepared } from "./IAutoMovieMotionHumanPrepared";

/**
 * What a person's film span shows, ready to be read at any second: one motion
 * and the readers of its live inputs.
 */
export interface IAutoMovieMotionHumanComposed {
  /** The motion, on film seconds. */
  motion: IAutoMovieMotionHumanPrepared;

  /** The motion without the tracks that read a frame of the body itself. */
  free: IAutoMovieMotionHumanPrepared;

  /** Its live inputs, in the order of the motion's. */
  inputs: readonly IAutoMovieMotionHumanComposed.IInput[];
}

/** Operation-local contracts supporting IAutoMovieMotionHumanComposed. */
export namespace IAutoMovieMotionHumanComposed {
  /** A live input prepared. */
  export interface IInput {
    /** Whether its frame lies on the body itself. */
    own: boolean;

    /** The film seconds its tracks read it in, both ends included. */
    spans: readonly (readonly [number, number])[];

    /**
     * Read its frame at a second of its action, on the body's posture so far
     * when it is its own.
     */
    sample: (
      seconds: number,
      before?: (seconds: number) => IAutoMovieMotionHumanPosture,
    ) => IAutoMovieMotionFrameSample;
  }
}
