/**
 * Selects the complete narrative or one exact part of a long narrative.
 *
 * The scope filters scripts and screenplays. Treatments use every event
 * currently in that layer because treatments have no part folders.
 */
export type AutoMovieEvidenceNarrativeScope =
  | AutoMovieEvidenceNarrativeScope.ICompleteWork
  | AutoMovieEvidenceNarrativeScope.IFirstPartPilot;

/** The narrative scope variants. */
export namespace AutoMovieEvidenceNarrativeScope {
  /** Selects every authored scene or episode on either narrative route. */
  export interface ICompleteWork {
    /** Complete-work scope, the default when no scope is supplied. */
    mode: "complete-work";
  }

  /** Selects one exact script and screenplay part on the long route. */
  export interface IFirstPartPilot {
    /** Scope of one part, usually the first. */
    mode: "first-part-pilot";

    /**
     * The part's folder, such as `001-opening`. It is found at any depth, so a
     * folder of the film may stand above it. Write `film/001-opening` when
     * several films hold a part of that name.
     */
    part: string;
  }
}
