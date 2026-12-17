import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Weightless drift between a push-off and a catch on the enclosing clock. */
export interface IAutoMovieMotionHumanPartCoast<
  Instant extends string = string,
> {
  /** Bind the coast operation after timing succeeds. */
  readonly type: "coast";

  /** The push-off, catch and spin without the enclosing clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ICoast<Instant>, "phases">;
}
