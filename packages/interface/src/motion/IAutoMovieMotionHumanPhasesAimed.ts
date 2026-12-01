/** A movement that stops on a target, timed by its distance and size. */
export interface IAutoMovieMotionHumanPhasesAimed {
  /** The variant's tag. */
  type: "aimed";

  /** The distance travelled, metres. */
  reach: number;

  /** The target's width across the grip or the touch, metres; 0 for a point. */
  target: number;
}
