import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Slide a lying body to a partner's region and follow it from contact. */
export interface IAutoMovieMotionHumanPartNestle<
  Instant extends string = string,
> {
  /** Bind the nestle operation after timing succeeds. */
  readonly type: "nestle";

  /** The partner, regions, gap and window without the enclosing clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.INestle<Instant>, "phases">;
}
