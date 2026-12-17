/** Place a local transform under a captured root over their common time interval. */
export interface IAutoMovieMotionComposeFrame {
  /** The operation to prepare. */
  readonly type: "composeFrame";

  /** Authored diagnostic location. */
  readonly source: string;

  /**
   * Earlier capture mapping the parent frame to world metres.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly parent: number;

  /**
   * Earlier transform hold or curve mapping its own source into the parent
   * frame. Its time inputs are needed only if the capture succeeded or some
   * other operation also requested this local transform.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly local: number;
}
