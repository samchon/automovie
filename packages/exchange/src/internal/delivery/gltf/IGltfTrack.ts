import type {
  AutoMovieExportMetric,
  IAutoMovieExportSource,
} from "@automovie/interface";

import type { IGltfOptics } from "./IGltfOptics";

/** A resolved channel and its independently measured sample domain. */
export interface IGltfTrack {
  /** Provider metadata and mandatory times. */
  readonly channel: IAutoMovieExportSource.IChannel;
  /** Index into the provider's sample. */
  readonly slot: number;
  /** Recipient node index. */
  readonly node: number;
  /** Optical property resolved through this frame, when present. */
  readonly optics?: IGltfOptics;
  /** Required component count for a single sample. */
  readonly width: number;
  /** Unit of local residual. */
  readonly metric: AutoMovieExportMetric;
}
