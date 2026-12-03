import type { IAutoMovieMotionHumanWallRunRun } from "./IAutoMovieMotionHumanWallRunRun";
import type { IAutoMovieMotionHumanWallRunWallStep } from "./IAutoMovieMotionHumanWallRunWallStep";

/**
 * Using a staged wall's face as a brief foot support while moving: a wall step
 * plants one foot on the face, and a wall run steps up the face to catch the
 * wall's top in a cat hang, the hands on the top's edge and the feet on the
 * face. Register `HumanWallRun.wallRun` to use it. A tic-tac composes a wall
 * step and a `jump` to the redirected landing; a wall flip composes a wall step
 * and a `jump` with a backward somersault.
 *
 * Every wall contact is checked against the face's friction cone, and a top
 * beyond the climber's reach from the steps is refused with the shortfall.
 */
export namespace IAutoMovieMotionHumanWallRun {
  /** Parameters: a wall step or a wall run. */
  export type IParams =
    | IAutoMovieMotionHumanWallRunWallStep
    | IAutoMovieMotionHumanWallRunRun;
}
