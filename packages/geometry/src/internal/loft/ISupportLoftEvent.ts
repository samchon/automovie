/** One feasible isolated triple-plane incidence before station coalescing. */
export interface ISupportLoftEvent {
  /** Normalized phase of the determinant root within this span. */
  phase: number;

  /** Ascending ordinals of the three incident planes. */
  triple: [number, number, number];

  /**
   * Bernstein coefficients over the span of the distance between the pair's
   * crossing and the third line, metres. The event is one of its zeros.
   */
  slack: readonly number[];

  /** Plane-pair curve key used to verify the candidate's feasibility. */
  pair: string;
}
