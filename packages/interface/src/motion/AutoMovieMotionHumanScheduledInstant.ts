/**
 * A scheduled instant expressed as film seconds or a reference to a named
 * action event with an optional occurrence and seconds offset. Layer and
 * prop-track scheduling resolve the same representation.
 */
export type AutoMovieMotionHumanScheduledInstant =
  | number
  | AutoMovieMotionHumanScheduledInstant.Source
  | AutoMovieMotionHumanScheduledInstant.ISavedReference;

export namespace AutoMovieMotionHumanScheduledInstant {
  /**
   * A tagged instant, the form scheduling reads once a bare number becomes
   * `film` and a saved untagged reference becomes `reference`.
   */
  export type Source = IFilm | IReference;

  /** An instant given directly in film seconds. */
  export interface IFilm {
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

  /** An instant read from a named event of an action or cue. */
  export interface IReference {
    /** Discriminant of the event reference. */
    type: "reference";

    /** Never present: a reference states no film seconds. */
    seconds?: never;
    /** Action or cue id supplying the reference event. */
    of: string;
    /** Reference event name; omitted uses the referenced action's default event. */
    event?: string;
    /** Zero-based occurrence index of a repeated event; defaults to 0. */
    index?: number;
    /** Signed seconds added to the reference instant; defaults to zero. */
    offset?: number;
  }

  /** An earlier untagged event reference, read as `IReference`. */
  export interface ISavedReference extends Omit<IReference, "type"> {
    /** Absent: the supplied `of` identifies the variant. */
    type?: never;
  }
}
