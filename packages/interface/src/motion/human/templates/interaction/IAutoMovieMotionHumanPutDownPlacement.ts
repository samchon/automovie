import type { IAutoMovieMotionHumanPutDownBone } from "./IAutoMovieMotionHumanPutDownBone";
import type { IAutoMovieMotionHumanPutDownSocket } from "./IAutoMovieMotionHumanPutDownSocket";
import type { IAutoMovieMotionHumanPutDownWorld } from "./IAutoMovieMotionHumanPutDownWorld";

/**
 * The tagged placement: a world point, a performer bone or a receiving
 * socket. Saved records omit the tag and are read by which of `to`, `on` and
 * `onto` they supply.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanPutDownPlacement =
  | IAutoMovieMotionHumanPutDownWorld
  | IAutoMovieMotionHumanPutDownBone
  | IAutoMovieMotionHumanPutDownSocket;
