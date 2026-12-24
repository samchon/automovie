import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionManner,
} from "@automovie/interface";

/**
 * The clock of a gesture of the trunk, the head or the shoulders: `prepare`, the
 * attitude reached at `stroke`, and the way back from `strokeLeave`.
 */
export function bodyGesture(
  props: bodyGesture.ITiming,
): IAutoMovieMotionHumanPhases.ISequence<string> {
  const { approach, hold, retract, manner } = props;
  return {
    phases: [
      { name: "prepare", length: approach },
      { name: "stroke", length: hold, still: true },
      ...(retract === undefined ? [] : [{ name: "strokeLeave", length: retract }]),
    ],
    ...(manner === undefined ? {} : { manner }),
  };
}

/** Companion types of {@link bodyGesture}. */
export namespace bodyGesture {
  /** The times of a gesture of the body. */
  export interface ITiming {
    /**
     * Seconds from the entered posture to the attitude.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds the attitude is held.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;

    /**
     * Seconds back to the entered posture. The attitude stays to the end of the
     * action when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly retract?: number;

    /** The quality of the movement; none when absent. */
    readonly manner?: IAutoMovieMotionManner;
  }
}
