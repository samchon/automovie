import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Admit standing or airborne entry unless a carrier supplies the support. */
export interface IAutoMovieMotionHumanPartEnteredStanding {
  /** The operation that produces the part. */
  readonly type: "enteredStanding";

  /** Arguments bound to the enclosing composition's clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IEntered, "phases">;
}
