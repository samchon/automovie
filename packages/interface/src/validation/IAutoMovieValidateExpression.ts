import type { IAutoMovieExpression } from "../expression/IAutoMovieExpression";
import type { IAutoMovieViolationAppendRangeSink } from "./IAutoMovieViolationAppendRangeSink";
import type { IAutoMovieViolationCollector } from "./IAutoMovieViolationCollector";

/** Inputs of expression admission, with an optional violation sink. */
export namespace IAutoMovieValidateExpression {
  /**
   * Admit preset/channel membership, intensity/weight ranges and duplicate
   * ARKit channels.
   *
   * A supplied sink is advanced and returned unchanged. Omission creates a full
   * collector; a narrower supplied sink is required because it is returned.
   */
  export interface IInjectedProps<
    Sink extends IAutoMovieViolationAppendRangeSink =
      IAutoMovieViolationCollector,
  > extends IInput {
    /** Borrowed sink, advanced and returned unchanged. */
    collector: Sink;
  }

  /** Inputs for expression admission with an optional violation sink. */
  export interface IProps<
    Sink extends IAutoMovieViolationAppendRangeSink =
      IAutoMovieViolationCollector,
  > extends IInput {
    /**
     * Borrowed sink, advanced and returned unchanged; omitted, a fresh full
     * collector.
     */
    collector?: Sink;
  }

  /** The expression to admit and the diagnostic address it reports under. */
  export interface IInput {
    /**
     * Borrowed preset and optional blendshape weights with inclusive 0..1
     * magnitudes.
     */
    expression: IAutoMovieExpression;

    /** Base diagnostic address, defaulting to $input. */
    path?: string;
  }
}
