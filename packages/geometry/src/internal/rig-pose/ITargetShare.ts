/** What one channel adds to the weight of a morph target. */
export interface ITargetShare {
  /** Number of the channel among the coordinates of the rig. */
  readonly channel: number;

  /** Weight for a unit of the channel. */
  readonly factor: number;
}
