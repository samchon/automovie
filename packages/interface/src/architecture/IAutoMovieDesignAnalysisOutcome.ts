/**
 * What one attempted reading of a frame actually produced.
 *
 * `observed` is the only outcome that carries readings. An analysis this host
 * cannot perform is `unsupported`, and one that was simply never executed is
 * `not-run`; both carry a reason and no candidates, so an absent reading is
 * never mistaken for a clean sheet.
 */
export type IAutoMovieDesignAnalysisOutcome =
  | IAutoMovieDesignAnalysisOutcome.IObserved
  | IAutoMovieDesignAnalysisOutcome.IUnsupported
  | IAutoMovieDesignAnalysisOutcome.INotRun;

export namespace IAutoMovieDesignAnalysisOutcome {
  /** The success variant of `IAutoMovieDesignAnalysisOutcome`. */
  export interface IObserved {
    /** The reading ran and produced candidates. */
    success: true;

    /**
     * Candidate ids this analysis produced; at least one, each resolving in the
     * document and named once.
     *
     * An analysis reads one frame, so every candidate here is built from marks
     * on that same frame. Correlating two sheets is the authored building's job
     * through {@link IAutoMovieDesignEvidence}, which may cite candidates from
     * any frame of any document.
     */
    candidates: string[];
  }

  /**
   * The `type: "unsupported"` failure variant of
   * `IAutoMovieDesignAnalysisOutcome`.
   */
  export interface IUnsupported {
    /** This host cannot perform the reading at all. */
    success: false;

    /** Discriminant: this host has no means to perform the reading. */
    type: "unsupported";

    /** Non-blank statement of what is missing. */
    reason: string;
  }

  /** The `type: "not-run"` failure variant of `IAutoMovieDesignAnalysisOutcome`. */
  export interface INotRun {
    /** The reading is possible but was not executed. */
    success: false;

    /** Discriminant: the reading is possible but was never executed. */
    type: "not-run";

    /** Non-blank statement of why it was skipped. */
    reason: string;
  }
}
