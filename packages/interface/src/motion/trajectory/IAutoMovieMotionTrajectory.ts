import type {
  IAutoMovieMotionTrajectoryClothoid,
} from "./IAutoMovieMotionTrajectoryClothoid";
import type {
  IAutoMovieMotionTrajectoryStraight,
} from "./IAutoMovieMotionTrajectoryStraight";
import type {
  IAutoMovieMotionTrajectoryTurn,
} from "./IAutoMovieMotionTrajectoryTurn";

/**
 * The pieces of a way over the ground: straights, circular turns and clothoids,
 * laid one behind the other. They say where the way goes and nothing of when.
 *
 * Curvature is signed in one over metres, positive where the way bends to the
 * left of the one who follows it, from `+Z` toward `+X` seen from above.
 */
export namespace IAutoMovieMotionTrajectory {
  /** One piece of a way. */
  export type ILeg =
    | IAutoMovieMotionTrajectoryStraight
    | IAutoMovieMotionTrajectoryTurn
    | IAutoMovieMotionTrajectoryClothoid;

  /** What every piece may state beside its shape. */
  export interface ILegBase {
    /**
     * Metres gained over the piece, negative for a descent. The grade is the same
     * all along it. Absent, the piece is level.
     */
    rise?: number;

    /**
     * Whether the piece is followed backward, with the facing kept, like a car that
     * backs out. Absent, it is followed forward.
     */
    reverse?: boolean;

    /**
     * Whether the way breaks off at the end of the piece: the next one begins with
     * its own bend and grade at once, which only a stop allows. Absent, a jump
     * between the two is eased.
     */
    corner?: boolean;
  }

  /**
   * How the curvature of a clothoid runs from `a` at its begin to `b` at its end,
   * at the share `t` of its length.
   *
   * - `clothoid`: evenly, `a + (b - a) t`, the Euler spiral of road and rail. The
   *   rate of the curvature steps at both ends.
   * - `bloss`: by `a + (b - a) (3 t^2 - 2 t^3)`, the railway transition of Bloss.
   *   The rate is 0 at both ends, and the whole turn is the same.
   */
  export type Easement = "clothoid" | "bloss";
}
