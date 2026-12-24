import type {
  AutoMovieExportMetric,
  IAutoMovieExportSource,
} from "@automovie/interface";

import type { IGltfOptics } from "./IGltfOptics";
import type { IGltfOutput } from "./IGltfOutput";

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
  /** Properties that one sample sets, in the order of its components. */
  readonly outputs: readonly IGltfOutput[];
  /** Required component count for a single sample. */
  readonly width: number;
  /** Unit of local residual. */
  readonly metric: AutoMovieExportMetric;
}
