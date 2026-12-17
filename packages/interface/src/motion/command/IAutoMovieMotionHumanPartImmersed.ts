import type { IAutoMovieMotionHumanWater } from "../human/templates/interaction/IAutoMovieMotionHumanWater";

/** Let water carry and slow the body: afloat, gliding, stroking or stopping. */
export interface IAutoMovieMotionHumanPartImmersed<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "immersed";

  /** The water, how the body moves in it and the instants on the clock. */
  readonly props: IAutoMovieMotionHumanWater.IImmersed<Instant>;
}
