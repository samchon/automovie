import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMoving } from "../frame-moving/IMoving";
import type { RateBound } from "../mass-movement/RateBound";

/** A shifted frame whose fitted curves cannot decide a target during preparation. */
export interface IMovedSource {
  /** All input changes, including those of the moving axes. */
  readonly cuts: readonly number[];

  /** Read the original frame and shifts on the requested side. */
  readonly read: (second: number, side: AutoMovieCompilerSide) => IMoving | null;

  /** Bound the same law between changes. */
  readonly rates: (start: number, end: number) => RateBound;
}
