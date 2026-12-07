export interface ITiming {
  settled: number;
  arrived: number;
  end: number;
  /**
   * The travel's ratio at a time.
   */
  ratio: (t: number) => number;
}
