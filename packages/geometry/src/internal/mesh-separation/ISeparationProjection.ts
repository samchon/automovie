/** Outward bounds for one query projection and its direction norm. */
export interface ISeparationProjection {
  low: number;
  high: number;
  normUpper: number;
}
