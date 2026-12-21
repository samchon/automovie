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
    /** Upright oscillation at zero forward speed. Angles and phases are in radians. */
    readonly rhythm?: {
      /** Angular frequency of the common cycle at the reference stature, rad/s. */
      readonly rate: number;
      readonly stature: number;
      /** Shoulder sweep and opposing arm oscillation. */
      readonly sweep: { readonly beats: number; readonly phase: number; readonly bias: number; readonly amplitude: number };
      readonly alternate: { readonly beats: number; readonly phase: number; readonly amplitude: number };
      /** Opposed ankle excursion forward as a share of stature. */
      readonly kick: { readonly beats: number; readonly phase: number; readonly excursion: number };
    };
  };
}
