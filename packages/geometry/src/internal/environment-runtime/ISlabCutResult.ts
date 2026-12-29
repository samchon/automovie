import type {
  IAutoMoviePlanarRegion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { EnvironmentFault } from "./EnvironmentFault";

/** Result of applying one or more 2D cuts to a closed slab of uniform thickness (#8828). */
export interface ISlabCutResult {
  /** Surviving 2D planar regions of the slab after valid through cuts. */
  readonly remaining: readonly IAutoMoviePlanarRegion[];
  /** Change in topological genus (number of interior handles / holes). */
  readonly genusDelta: number;
  /** Count of open boundary edges on the resulting closed solid (always 0). */
  readonly openEdges: number;
  /** Exact volume removed by all applied through cuts in cubic metres. */
  readonly removedVolume: number;
  /** Applied interior cut rings after merging overlapping interior cuts. */
  readonly holes: readonly (readonly IAutoMovieVector2[])[];
  /** Findings emitted for insufficient depth or overlapping cuts. */
  readonly faults: readonly EnvironmentFault[];
}
