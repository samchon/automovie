import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";

/**
 * A glide the body travels itself on worn runners: roller skates, ice skates
 * or skis.
 *
 * @template Instant The instants the phases name.
 */
export interface IAutoMovieMotionHumanBaseGlideRunner<
  Instant extends string = string,
> extends IAutoMovieMotionHumanBase.IGlideTravel<Instant> {
  /** The variant's tag. */
  type: "runner";
}
