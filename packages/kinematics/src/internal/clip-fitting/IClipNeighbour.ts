/** A sample beside another one, from which a rate is read. */
export interface IClipNeighbour {
  /** Number of the sample. */
  readonly index: number;

  /**
   * Number of the sample with which it is compared: the one whose rate is asked, or in a
   * recording that repeats the same moment in the pass before or behind.
   */
  readonly from: number;

  /** Seconds from the one whose rate is asked, negative before it. */
  readonly seconds: number;
}
