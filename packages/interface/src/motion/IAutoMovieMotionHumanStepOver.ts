import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanCrossing } from "./IAutoMovieMotionHumanCrossing";

/**
 * The step-over action template's parameters.
 *
 * @todo Delete: `IAutoMovieMotionHumanStep.IOver` is the stride's contract.
 */
export namespace IAutoMovieMotionHumanStepOver {
  /** Parameters. */
  export interface IParams {
    /**
     * The obstacle's prop subject: a kerb or a hurdle, whose near edge, height
     * and depth its contacts declare.
     */
    obstacle: string;

    /** The leading foot; `right` when absent. */
    lead?: "left" | "right";

    /**
     * How it is performed: the manner's tempo scales the whole crossing's time,
     * every phase keeping its share; neutral when absent.
     */
    manner?: IAutoMovieMotionManner;

    /**
     * The level surface beyond the obstacle both feet land on, such as a
     * bathtub's floor inside its rim, higher or lower than the floor the step
     * leaves; the feet land at the starting floor's height when absent. The
     * landing must lie on it, or the step is refused.
     */
    onto?: IAutoMovieMotionHumanCrossing.ISurface;
  }
}
