import type { IAutoMovieMotionHumanContactWindowNamedSocket } from "./IAutoMovieMotionHumanContactWindowNamedSocket";
import type { IAutoMovieMotionHumanContactWindowSocketPoint } from "./IAutoMovieMotionHumanContactWindowSocketPoint";

/**
 * The tagged held point; a bare socket name and a saved bare point are its
 * untagged forms.
 */
export type IAutoMovieMotionHumanContactWindowSocketSelection =
  | IAutoMovieMotionHumanContactWindowNamedSocket
  | IAutoMovieMotionHumanContactWindowSocketPoint;
