import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Lower the performer onto the palms and knees or the front of the body. */
export interface IAutoMovieMotionHumanPartCrawlDown<
  Instant extends string = string,
> {
  /** Bind the operation only after its prerequisites succeed. */
  readonly type: "crawlDown";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ICrawlDown<Instant>, "phases">;
}
