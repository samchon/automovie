import type { IAutoMovieMotionHumanContactWindowNamedSocket } from "./IAutoMovieMotionHumanContactWindowNamedSocket";
import type { IAutoMovieMotionHumanContactWindowSocketPoint } from "./IAutoMovieMotionHumanContactWindowSocketPoint";

/**
 * The tagged held point; a bare socket name and a saved bare point are its
 * untagged forms.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type IAutoMovieMotionHumanContactWindowSocketSelection =
  | IAutoMovieMotionHumanContactWindowNamedSocket
  | IAutoMovieMotionHumanContactWindowSocketPoint;
