import type { IAutoMovieMotionHumanSoftTextile } from "./human/templates/interaction/IAutoMovieMotionHumanSoftTextile";

/**
 * Derive measurements from the prop's declared subject.
 *
 * @todo Waits for the engine to publish, for the identifier of any entity, one
 *   compiled motion of joint tracks, contacts, attachments and events. Then
 *   that one record replaces this type.
 */
export interface IAutoMovieMotionTextile extends Omit<
  IAutoMovieMotionHumanSoftTextile,
  "model"
> {
  /** A second, precompiled model cannot supply this prop's dimensions. */
  readonly model?: never;
}
