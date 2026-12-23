import type { IAutoMovieMotionHumanContactWindowNamedSocket } from "./IAutoMovieMotionHumanContactWindowNamedSocket";
import type { IAutoMovieMotionHumanContactWindowSocketPoint } from "./IAutoMovieMotionHumanContactWindowSocketPoint";

/**
 * The tagged held point; a bare socket name is its short form.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type IAutoMovieMotionHumanContactWindowSocketSelection =
  | IAutoMovieMotionHumanContactWindowNamedSocket
  | IAutoMovieMotionHumanContactWindowSocketPoint;
