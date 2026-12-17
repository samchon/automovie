/**
 * Partition of a rest surface into charts, each drawn flat by an orthogonal
 * projection along its own normal.
 */
export interface IHumanSkinCharts {
  /** Number of charts. */
  readonly count: number;

  /** Chart number per triangle. */
  readonly chart: Int32Array;

  /**
   * Nine numbers per chart: the unit tangent, bitangent and normal. They form
   * a right-handed frame, and every triangle of the chart faces its normal, so
   * a chart is never mirrored.
   */
  readonly frames: Float64Array;
}
