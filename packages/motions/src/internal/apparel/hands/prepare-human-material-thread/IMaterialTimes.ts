/** The pass and part boundaries in action seconds. */
export interface IMaterialTimes {
  /** The hand arrives before the rim. */
  ready: number;

  /** The hand crosses the rim. */
  opening: number;

  /** The hand leaves the rim behind. */
  clear: number;

  /** The action ends. */
  end: number;
}
