import type { IAutoMovieSequenceClipKey } from "@automovie/interface";

import type { ISpan } from "./ISpan";

/** A clip above the entries. Its active span is its central span. */
export interface ILayerSpan extends ISpan {
  /** Where the sequence declares the clip. */
  readonly segments: readonly (string | number)[];
  readonly weights: readonly IAutoMovieSequenceClipKey[] | null;
}
