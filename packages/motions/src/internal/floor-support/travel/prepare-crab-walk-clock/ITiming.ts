export interface ITiming {
  settled: number;
  arrived: number;
  end: number;
  /**
   * The travel's ratio at a time.
   */
  ratio: (t: number) => number;
  /** Normalized time at a travel share, when the phase provides its inverse. */
  inverse?: (share: number) => number;
}
