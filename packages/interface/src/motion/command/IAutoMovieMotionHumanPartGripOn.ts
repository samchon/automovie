import type { IAutoMovieMotionHumanGrip } from "../human/hand/IAutoMovieMotionHumanGrip";
import type { IAutoMovieMotionHumanPartReachArm } from "./IAutoMovieMotionHumanPartReachArm";

/** Grip a site with a prepared hand. */
export interface IAutoMovieMotionHumanPartGripOn<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "gripOn";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanGrip.IOn<Instant>, "phases" | "beneath">
    & Pick<IAutoMovieMotionHumanPartReachArm<Instant>["props"], "beneath">;
}
