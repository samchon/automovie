import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Bring a carried object into the crook of the supporting arm. */
export interface IAutoMovieMotionHumanPartCustodyCradle<
  Instant extends string = string,
> {
  /** Bind the operation only after its prerequisites succeed. */
  readonly type: "custodyCradle";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.ICradle<Instant>, "phases">;
}
