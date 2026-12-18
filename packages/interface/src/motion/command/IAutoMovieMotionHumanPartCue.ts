/**
 * Give another entity a cue it answers with its own movement, such as a rider's
 * leg aid to a horse.
 */
export interface IAutoMovieMotionHumanPartCue<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "cue";

  /** The cued entity, the cue and its instant. */
  readonly props: {
    /** The cued entity's subject. */
    readonly entity: string;

    /** The cue's name in the entity's vocabulary (`legAid`, `whip`, `halt`). */
    readonly name: string;

    /** The instant the cue is given. */
    readonly time: Instant;
  };
}
