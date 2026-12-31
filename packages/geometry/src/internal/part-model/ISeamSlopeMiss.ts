/** Why the slopes of a seam are not proven over one of its spans. */
export interface ISeamSlopeMiss {
  readonly span: number;

  /** Degrees found at a place that exceeds the limit, or `null` where no excess was found. */
  readonly angle: number | null;

  /** Whether a side has no tangent plane at a place of the span. */
  readonly flat: boolean;
}
