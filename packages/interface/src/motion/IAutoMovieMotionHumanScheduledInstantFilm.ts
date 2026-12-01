/** An instant given directly in film seconds. */
export interface IAutoMovieMotionHumanScheduledInstantFilm {
  /** Discriminant of the film-seconds instant. */
  type: "film";

  /** The instant on the film clock, in seconds. */
  seconds: number;

  /** Never present: a film instant references no action or cue. */
  of?: never;

  /** Never present: a film instant names no event. */
  event?: never;

  /** Never present: a film instant has no occurrence index. */
  index?: never;

  /** Never present: a film instant has no offset. */
  offset?: never;
}
