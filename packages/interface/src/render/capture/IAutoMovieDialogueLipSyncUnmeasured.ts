/** A line listed without a measurement; it does not block publication. */
export interface IAutoMovieDialogueLipSyncUnmeasured {
  /** Line id. */
  line: string;
  /** The bound actor, or null when the speaker binds to none. */
  actor: string | null;
  /** The line was not measured. */
  status: "unmeasured";
  /**
   * Why: no actor is bound to the speaker, or no play that is shown during the line stages
   * the actor with a body that has the sound of its binding.
   */
  reason: "speaker-not-bound" | "voice-not-staged";
}
