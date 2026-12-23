/**
 * A line listed without a measurement; it does not block publication.
 *
 * @todo Waits for the engine to tie any declared channel to a sound. Then that
 *   channel replaces the mouth here.
 */
export interface IAutoMovieDialogueLipSyncUnmeasured {
  /** Line id. */
  line: string;
  /** The bound actor, or null when the speaker binds to none. */
  actor: string | null;
  /** The line was not measured. */
  status: "unmeasured";
  /**
   * Why: the jaw follows the line's own loudness, no single actor is bound,
   * or the subject never read the actor's mouth.
   */
  reason: "envelope-jaw" | "speaker-not-bound" | "mouth-not-drawn";
}
