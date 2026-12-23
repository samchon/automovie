/** One link with the joint that leads to it. */
export interface IAutoMovieResolvedLink {
  /** Id in the rig. */
  readonly id: string;

  /** Number of the parent link, -1 for the root. */
  readonly parent: number;

  /**
   * Number of the last link behind it. A link and all links behind it follow each
   * other without a gap, and so do their coordinates.
   */
  readonly last: number;

  /** Number of the joint in the declared rig, -1 for the root. */
  readonly joint: number;

  /** Number of its joint's first coordinate, -1 when it has none. */
  readonly first: number;

  /** How many coordinates its joint has. */
  readonly count: number;
}
