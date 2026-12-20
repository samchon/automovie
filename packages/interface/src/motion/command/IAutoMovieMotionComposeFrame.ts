/** Place a local transform under a captured root over their common time interval. */
export interface IAutoMovieMotionComposeFrame {
  /** The operation to prepare. */
  readonly type: "composeFrame";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Id of the capture mapping the parent frame to world metres. */
  readonly parent: string;

  /**
   * Earlier transform hold or curve mapping its own source into the parent
   * frame. Its time inputs are needed only if the capture succeeded or some
   * other operation also requested this local transform.
   */
  readonly local: string;
}
