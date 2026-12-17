import type {
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
} from "@automovie/interface";

import type { MovementResult } from "./MovementResult";

/**
 * Prepare a named source movement.
 *
 * One movement object named twice is prepared once.
 */
export type PrepareMovement = (
  movement: IAutoMovieMotionMovement,
  path: string,
) => MovementResult<IAutoMovieMotionMoved>;
