/**
 * Give another entity a cue it answers with its own movement, such as a rider's
 * leg aid to a horse.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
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
