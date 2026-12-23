import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";

/**
 * A glide the body travels itself on worn runners: roller skates, ice skates
 * or skis.
 *
 * @template Instant The instants the phases name.
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseGlideRunner<
  Instant extends string = string,
> extends IAutoMovieMotionHumanBase.IGlideTravel<Instant> {
  /** The variant's tag. */
  type: "runner";
}
