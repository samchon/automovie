/**
 * A rising trot paced by the strides on a cue track.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanRidePostingCue {
  /** Discriminant of the cue-track stride clock. */
  type: "cue";

  /**
   * The performance's cue track holding the footfalls of one diagonal; the
   * seat is down at each of its instants.
   */
  cue: string;

  /** Never present: a cue track states no fixed period. */
  seconds?: never;
}
