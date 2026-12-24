import type { IAutoMovieMotionHumanHeldWork } from "./IAutoMovieMotionHumanHeldWork";

/**
 * The held prop takes another prop onto one of its sockets.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanHeldWorkTaken
  extends IAutoMovieMotionHumanHeldWork.IBase {
  /** Discriminator: a take. */
  type: "take";

  /** A prop set on one of the held prop's sockets at the work's end. */
  take: IAutoMovieMotionHumanHeldWork.IMount;

  /** Absent from a take. */
  at?: never;

  /** Absent from a take. */
  push?: never;
}
