import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/** The requested scalar result of one command. */
export interface IAutoMovieMotionScalarOutput {
  /** The result category. */
  readonly type: "scalar";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** Result in the producing law’s original units and failure policy. */
  readonly value: number;
}
