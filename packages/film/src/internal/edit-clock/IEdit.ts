import type { IAutoMovieSequenceDisplay } from "@automovie/interface";

import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";

export interface IEdit {
  readonly display: IAutoMovieSequenceDisplay;
  readonly spans: readonly ISpan[];
  /** Clips of all layers from the bottom to the top, each layer in playback order. */
  readonly layers: readonly ILayerSpan[];
  /** Off-grid cuts indexed by their published display second. */
  readonly layerBoundaries?: ReadonlyMap<number, IRatio>;
  /**
   * Contiguous non-overlapping monotone runs partitioning `layers` in original
   * index order, computed once in `layoutEdit` for O(L log(C / L)) lookup.
   */
  readonly layerRuns?: readonly (readonly ILayerSpan[])[];
  /** Earliest clip start and latest clip end across all valid `layerRuns`. */
  readonly layerMinStart?: IRatio;
  readonly layerMaxEnd?: IRatio;
  /** Sorted disjoint merged intervals covered by at least one valid layer clip. */
  readonly layerSpans?: readonly (readonly [IRatio, IRatio])[];
  readonly count: number;
  readonly boundaries: ReadonlyMap<number, IRatio>;
}
