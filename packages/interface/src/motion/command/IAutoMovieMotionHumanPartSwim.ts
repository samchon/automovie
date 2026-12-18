import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Swim whole cycles of a stroke at the water's surface. */
export interface IAutoMovieMotionHumanPartSwim<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "swim";

  /** The stroke, the water, the course and the window. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ISwim<Instant>, "phases"> & {
    /**
     * Degrees the course turns toward the left by its end, from -90 to 90, for
     * a `dogPaddle`; straight when absent.
     *
     * @minimum -90
     * @maximum 90
     */
    readonly turn?: number;
  };
}
