import type { IAutoMovieVector2 } from "@automovie/interface";

import type { IKeyedSegmentFault } from "./IKeyedSegmentFault";
import type { ISampledKeyedSegment } from "./ISampledKeyedSegment";

/** Sampled chain together with its O(1) key lookup table and all findings. */
export interface ISampledKeyedChain {
  readonly points: readonly IAutoMovieVector2[];
  readonly closed: boolean;
  readonly segments: readonly ISampledKeyedSegment[];
  readonly byKey: ReadonlyMap<string, ISampledKeyedSegment>;
  readonly faults: readonly IKeyedSegmentFault[];
}
