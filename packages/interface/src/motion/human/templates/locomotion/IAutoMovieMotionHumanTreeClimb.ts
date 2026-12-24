import type { IAutoMovieMotionHumanTreeClimbClimb } from "./IAutoMovieMotionHumanTreeClimbClimb";
import type { IAutoMovieMotionHumanTreeClimbDescend } from "./IAutoMovieMotionHumanTreeClimbDescend";
import type { IAutoMovieMotionHumanTreeClimbSit } from "./IAutoMovieMotionHumanTreeClimbSit";

/**
 * Climbing a tree by its lower branches, sitting astride one, and climbing
 * down.
 *
 * The tree is a prop drawn with branches, publishing its `bole` and each
 * `branch<k>` as bars and each `seat<k>` as an astride seat. A climb grips the
 * lowest branch, walks the feet up the bole, hooks a heel over the branch and
 * stands on it, then climbs branch to branch, one hand or foot moving at a time
 * so three contacts bear between moves. A sit lowers the seat astride a
 * branch's seat, the legs hanging either side. A descent reverses the climb to
 * the lowest branch, then hangs from it and drops to the ground, or walks down
 * the bole. A lowest branch beyond the standing reach, or a stance that loads a
 * branch past its rupture load, is refused.
 *
 * Each hand or foot move takes 0.6 s (provisional), the support-climbing beat
 * of {@link IAutoMovieMotionHumanLadder}.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanTreeClimb {
  /** Parameters: a climb, a sit or a descent. */
  export type IParams =
    | IAutoMovieMotionHumanTreeClimbClimb
    | IAutoMovieMotionHumanTreeClimbSit
    | IAutoMovieMotionHumanTreeClimbDescend;
}
