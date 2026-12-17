import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFormationBounds } from "./IAutoMovieFormationBounds";

/** A bounded range of slots the viewer can regenerate independently. */
export interface IAutoMovieFormationChunk {
  /** Zero-based stable chunk index. */
  index: number;

  /** Inclusive first slot. */
  start: number;

  /** Number of slots in this chunk. */
  count: number;

  /** Anonymous slots rendered through instancing after hero exclusion. */
  anonymousCount: number;

  /** Exact world-space slot-position bounds, excluding model extents. */
  bounds: IAutoMovieFormationBounds;

  /** Binary64 running-mean centroid of the generated range positions. */
  centroid: IAutoMovieVector3;
}
