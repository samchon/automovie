/** What a file of pose key points leaves out over a run of frames, and why. */
export interface IAutoMoviePoseKeypointMiss {
  /** Id of the performer that has no key points, or `null` when the whole frame could not be read. */
  node: string | null;

  /** Index of the first output frame without them. */
  first: number;

  /** Index of the last one. All between miss them too. */
  last: number;

  /** The reasons of the findings, as one text. */
  reason: string;
}
