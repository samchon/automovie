import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieKeyedSegment } from "./IAutoMovieKeyedSegment";

/** An ordered open or closed 2D chain of keyed segments. */
export interface IAutoMovieKeyedChain {
  /** Starting corner of the first segment in metres. */
  readonly start: IAutoMovieVector2;

  /** When true, the chain closes back to `start`. */
  readonly closed?: boolean;

  /** Ordered segments of the chain. */
  readonly segments: readonly IAutoMovieKeyedSegment[];
}
