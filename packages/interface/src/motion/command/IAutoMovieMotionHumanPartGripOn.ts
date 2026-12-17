import type { IAutoMovieMotionHumanGrip } from "../human/hand/IAutoMovieMotionHumanGrip";

/** Grip a site with a prepared hand. */
export interface IAutoMovieMotionHumanPartGripOn<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "gripOn";

  /**
   * Use the single over slot as the explicit grip underlay. With "only",
   * leave the receiver's existing reach context unchanged.
   */
  readonly beneath?: true | "only";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanGrip.IOn<Instant>, "phases">;
}
