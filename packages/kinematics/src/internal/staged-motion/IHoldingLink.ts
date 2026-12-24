/** The link in which a root is written: all links of its body and the number of this one. */
export interface IHoldingLink {
  /** Seven numbers for each link of the holder: place, then attitude, in the world. */
  readonly frames: Float64Array;

  /**
   * Six numbers for each link of the holder: metres per second, then degrees per second.
   * `null` when they were not asked for.
   */
  readonly velocities: Float64Array | null;

  /** Number of the link. */
  readonly link: number;
}
