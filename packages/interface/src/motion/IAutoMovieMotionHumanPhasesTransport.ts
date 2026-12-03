/**
 * A movement in free space with no target to stop on (a swing out of the
 * way, a return to the side), timed by its distance.
 */
export interface IAutoMovieMotionHumanPhasesTransport {
  /** The variant's tag. */
  type: "transport";

  /** The distance travelled, metres. */
  reach: number;
}
