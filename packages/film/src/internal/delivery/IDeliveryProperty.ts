import type { AutoMovieExportMetric } from "@automovie/interface";

/** What the delivery must know about one animated property. */
export interface IDeliveryProperty {
  /** Quantity of the error. A second entry replaces the first for a directional light. */
  readonly metrics: readonly [AutoMovieExportMetric, AutoMovieExportMetric?];
  /** Numbers in one source key, or null where the source decides. */
  readonly components: number | null;
  /**
   * How two values differ and how the curve runs between them. `distance` is
   * the length of the difference, `turn` the angle between two orientations
   * on the sphere, `component` the largest difference of one number.
   */
  readonly measure: "distance" | "turn" | "component";
  /** A cubic curve may not fall below zero. Which values a key may have is tested where it is read. */
  readonly positive: boolean;
  /** Error a sampled channel is written within when the request states no budget, in the unit of the metric. */
  readonly tolerance: number;
  /** Written properties. Several entries receive one number each of the same key. */
  readonly streams: readonly [string, ...string[]];
}
