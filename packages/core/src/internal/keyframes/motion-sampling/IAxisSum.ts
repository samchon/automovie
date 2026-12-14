/** The layers' sum on one axis. */
export interface IAxisSum {
  /**
   * Summed weight of the layers that set the axis (non-null).
   */
  weight: number;
  /**
   * Summed weight×value of those layers.
   */
  weighted: number;
}
