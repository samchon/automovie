import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Move a held object on a named trajectory. */
export interface IAutoMovieMotionHumanPartCustodyMove<
  Instant extends string = string,
> {
  /** Bind the native operation when this instruction is reached. */
  readonly type: "custodyMove";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IMove<Instant>, "phases">;
}
