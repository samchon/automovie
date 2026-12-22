import type { IAutoMovieCompilerVerdict } from "@automovie/interface";

import type { IPreparedLimbKey } from "./IPreparedLimbKey";

export interface IPreparedLimbSpan {
  readonly start: number;
  readonly end: number;
  /** Decisive solved joint keys in ascending filmSecond order (with explicit left/right seam limits). */
  readonly keys: readonly IPreparedLimbKey[];
  /** Certified worst-case interval status across [start, end] (M6). */
  readonly certification: IAutoMovieCompilerVerdict;
}
