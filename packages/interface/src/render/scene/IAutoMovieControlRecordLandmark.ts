/**
 * How often the `coco-wholebody` pose channel drew one bound landmark over a
 * film: the frames it ended in each state of
 * `IAutoMovieWholeBodyLandmarkState`. The four counts add up to the clock's
 * frame count.
 */
export interface IAutoMovieControlRecordLandmark {
  /** COCO-WholeBody index of the landmark. */
  index: number;

  /** Inspection path of the skin its site lies on. */
  path: string;

  /**
   * Frames its keypoint was drawn in.
   *
   * @type uint
   */
  drawn: number;

  /**
   * Frames a surface hid it in.
   *
   * @type uint
   */
  hidden: number;

  /**
   * Frames it had no place in.
   *
   * @type uint
   */
  unavailable: number;

  /**
   * Frames it was bound but never drawn in, as a heel is.
   *
   * @type uint
   */
  undrawn: number;
}
