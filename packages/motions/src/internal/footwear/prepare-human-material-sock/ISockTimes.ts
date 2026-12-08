/** The sock passage's cues in action seconds. */
export interface ISockTimes {
  /** The foot lies whole outside the cuff. */
  ready: number;

  /** The toe reaches the cuff. */
  opening: number;

  /** The heel and toe lie past the cuff. */
  clear: number;

  /** The action ends. */
  end: number;
}
