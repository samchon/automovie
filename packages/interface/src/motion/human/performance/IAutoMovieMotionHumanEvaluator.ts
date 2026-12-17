import type { IAutoMovieMotionFrameSample } from "../../frame/IAutoMovieMotionFrameSample";
import type { IAutoMovieMotionHumanBody } from "../body/IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanPosture } from "../posture/IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanWork } from "../templates/interaction/IAutoMovieMotionHumanWork";
import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";
import type { IAutoMovieMotionHumanPrepared } from "./IAutoMovieMotionHumanPrepared";

/** Contracts of the shared evaluator (`AutoMovieMotionHumanEvaluator`). */
export namespace IAutoMovieMotionHumanEvaluator {
  /** One read of a prepared motion. */
  export interface ISample {
    /** The motion. */
    motion: IAutoMovieMotionHumanPrepared;

    /** The body it was prepared for. */
    body: IAutoMovieMotionHumanBody;

    /** The action second read, in [0, duration]. */
    time: number;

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
