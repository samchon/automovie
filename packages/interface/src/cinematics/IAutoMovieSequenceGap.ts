import type { IAutoMovieColor } from "../color";
import type { IAutoMovieCompilerNode } from "../compiler";

/** Explicit picture filler without a source clock. OpenTimelineIO gap.h. */
export interface IAutoMovieSequenceGap extends IAutoMovieCompilerNode {
  readonly type: "gap";

  /**
   * Duration in whole output frames.
   *
   * @exclusiveMinimum 0
   * @maximum 9007199254740991
   * @multipleOf 1
   */
  readonly frames: number;
  /** Solid linear colour. */
  readonly filler: Readonly<IAutoMovieColor>;
}
