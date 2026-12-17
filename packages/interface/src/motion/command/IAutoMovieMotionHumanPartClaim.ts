import type { IAutoMovieMotionHumanSlot } from "../human/templates/interaction/IAutoMovieMotionHumanSlot";

/** A claim on an entity site during the local phase window. */
export interface IAutoMovieMotionHumanPartClaim<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "claim";

  /** Arguments bound to the enclosing composition's clock. */
  readonly props: Omit<IAutoMovieMotionHumanSlot.IClaim<Instant>, "phases">;
}
