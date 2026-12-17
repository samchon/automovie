import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Fit shared custody while preserving both grips. */
export interface IAutoMovieMotionHumanPartCustodyShare<
  Instant extends string = string,
> {
  /** Bind the native operation when this instruction is reached. */
  readonly type: "custodyShare";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IShare<Instant>, "phases">;
}
