import type { IAutoMovieVector2 } from "@automovie/interface";

import type { IKeyedSegment } from "./IKeyedSegment";

/** An ordered open or closed 2D chain of keyed segments. */
export interface IKeyedChain {
  /** Starting corner of the first segment in metres. */
  readonly start: IAutoMovieVector2;
  /** When true, the chain closes back to `start`. */
  readonly closed?: boolean;
  /** Ordered segments of the chain. */
  readonly segments: readonly IKeyedSegment[];
}
