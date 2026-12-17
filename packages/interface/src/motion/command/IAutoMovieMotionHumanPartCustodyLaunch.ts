import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Release a held prop with the requested launch conditions. */
export interface IAutoMovieMotionHumanPartCustodyLaunch<
  Instant extends string = string,
> {
  /** Bind this operation after the preceding commands have run. */
  readonly type: "custodyLaunch";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.ILaunch<Instant>, "phases">;
}
