import type { IAutoMovieMotionHumanGrip } from "../human/hand/IAutoMovieMotionHumanGrip";

/** Grip a site with a prepared hand. */
export interface IAutoMovieMotionHumanPartGripOn<Instant extends string = string> {
  /** Operation requested by a reached input. */
  readonly type: "gripOn";

  /** Use the single declared over slot as the explicit underlay of this grip. */
  readonly beneath?: true;

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanGrip.IOn<Instant>, "phases">;
}
