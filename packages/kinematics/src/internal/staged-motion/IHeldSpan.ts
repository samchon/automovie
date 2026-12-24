import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IBodyCurves } from "./IBodyCurves";

/** A time in which a body and all that carry it keep their holders. */
export interface IHeldSpan {
  /** Its seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** From which side its begin and its end are read, so that both lie inside. */
  readonly sides: readonly [AutoMovieCompilerSide, AutoMovieCompilerSide];

  /** The body last and each holder before what it holds, from the one that is free. */
  readonly chain: readonly IBodyCurves[];
}
