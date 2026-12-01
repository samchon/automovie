import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";
import type { IAutoMovieMotionFrameSample } from "./IAutoMovieMotionFrameSample";
import type { IAutoMovieMotionHumanBody } from "./IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanPrepared } from "./IAutoMovieMotionHumanPrepared";
import type { IAutoMovieMotionHumanWork } from "./IAutoMovieMotionHumanWork";

/** Contracts of the shared evaluator (`AutoMovieMotionHumanEvaluator`). */
export namespace IAutoMovieMotionHumanEvaluator {
  /** One read of a prepared motion. */
  export interface ISample {
    /** The motion. */
    motion: IAutoMovieMotionHumanPrepared;

    /** The body it was prepared for. */
    body: IAutoMovieMotionHumanBody;

    /** The action second read, in [0, duration]. */
    seconds: number;

    /** The channels read; all when absent. */
    channels?: readonly AutoMovieMotionHumanChannel[];

    /** The posture the tracks lie over; the rest pose at the origin when absent. */
    beneath?: IAutoMovieMotionHumanPosture;

    /**
     * Each of the motion's inputs' frames at this second, in their order; one
     * no track reads then may be left out.
     */
    inputs: readonly (IAutoMovieMotionFrameSample | undefined)[];

    /** Told of each solve, fit or search, for a test; none is ever made. */
    work?: (work: IAutoMovieMotionHumanWork) => void;
  }
}
