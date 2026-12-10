import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";

/**
 * Baseball and softball fielding positions without the bat or the pitch: the
 * catcher's receiving crouch and fielding a ground ball. The performer throws
 * with the dominant hand and gloves the other; no glove is held, so the bare
 * glove hand stands for it.
 *
 * - Catcher's crouch: the deep squat on raised heels (`AutoMovieMotionHumanEveryday.crouch`'s
 *   `full` depth: the knees flexed 150 degrees, Escamilla 2001, and the trunk
 *   inclined 32.9 degrees, Endo, Miura and Sakamoto 2020), the glove's palm
 *   held open toward the pitch, fingers up, at `glove`; the throwing hand
 *   hangs from its shoulder beside its own leg.
 * - Ground ball: the parallel squat on flat heels (the `partial` depth: the
 *   knees flexed 100 degrees, Escamilla 2001, and the trunk inclined 34.7
 *   degrees, Kasahara et al. 2024), the glove's middle fingertip, the
 *   longest, on the floor a forearm ahead of the feet (the `floor` place),
 *   the reach leaning the trunk as far as the floor needs; the throwing palm
 *   faces the glove's palm a baseball's diameter above it, ready to cover the
 *   ball.
 *
 * Each is a phrase: into the position over the squat's descent, held, and
 * back to standing over the same time, the times of
 * `AutoMovieMotionHumanEveryday.crouch`'s depth.
 *
 * Not drafted: the batting stance, the swing, the bunt and the check swing,
 * which keep both hands on the bat (refused until a public strike keeps a
 * second hand on the struck tool); the pitch (a row of the throw); the
 * windmill pitch, the catcher's throw and base running slides.
 */
export namespace IAutoMovieMotionHumanBaseball {
  /** Parameters. */
  export interface IParams {
    /** The position. */
    kind: IAutoMovieMotionHumanBaseball.Kind;

    /**
     * Seconds the position is held, at least 0: the author's, since no source
     * times a fielder's wait for the pitch or the ball.
     */
    hold: number;

    /**
     * Where the catcher presents the glove's palm: its centre from the
     * standing pelvis along the performer's root frame as the action begins
     * (`+Z` ahead, `+Y` up, `+X` to the performer's left), metres, held there
     * in the world while the squat lowers the body. The origin is where the
     * pelvis stands over the rig origin at rest, so `{ x: 0.1, y: -0.3, z:
     * 0.55 }` sets a target a little below the standing hip, ahead of the
     * knees. No measured study places a catcher's target, so the author
     * does. Required for `catcherCrouch`; `groundBall` ignores it.
     */
    glove?: IAutoMovieVector3;

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
  }

  /**
   * The positions. `battingStance` is refused (`parameter` on `kind`) until a
   * public strike keeps a second hand on the bat.
   */
  export type Kind = "catcherCrouch" | "groundBall" | "battingStance";
}
