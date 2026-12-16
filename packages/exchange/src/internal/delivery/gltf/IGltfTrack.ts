import type { AutoMovieExportMetric, IAutoMovieExportSource } from "@automovie/interface";

/** A resolved channel and its independently measured sample domain. */
export interface IGltfTrack {
  /** Provider metadata and mandatory times. */
  readonly channel: IAutoMovieExportSource.IChannel;
  /** Index into the provider's sample. */
  readonly slot: number;
  /** Recipient node index. */
  readonly node: number;
  /** Required component count for a single sample. */
  readonly width: number;
  /** Unit of local residual. */
  readonly metric: AutoMovieExportMetric;
  /** Time to detached final values, in absolute source seconds. */
  readonly keys: Map<number, number[]>;
  /** First declared key after the clipped opening, advanced during evaluation. */
  cursor: number;
  /** Required local adaptive error budget for an opaque evaluator. */
  tolerance?: number;
  /** Interleaved source seconds and direct values observed off this track's keys. */
  observations?: Float64Array;
  /** Number of filled scalars in observations. */
  observed?: number;
  /** Largest independently observed local interpolation residual. */
  residual?: number;
  /** Absolute source time witnessing that residual. */
  witness?: number;
}
