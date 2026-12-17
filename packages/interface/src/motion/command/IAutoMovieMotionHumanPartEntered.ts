import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Support from the entered posture. */
export interface IAutoMovieMotionHumanPartEntered {
  /** The operation that produces the part. */
  readonly type: "entered";

  /** Republish the previously admitted resting posture on this entry. */
  readonly bindEnds?: true;

  /** Arguments bound to the enclosing composition's clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IEntered, "phases">;
}
