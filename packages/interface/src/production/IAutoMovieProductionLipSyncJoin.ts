/**
 * Binding and emission-timing metadata for supplied dialogue visemes.
 *
 * Composition names the intended mouth layer over authored expression at
 * emission time. The join helper returns metadata and ranges; it neither
 * verifies actor existence nor applies expression, and currently has only test
 * callers. Audio propagation delay is separate from this emission clock.
 */
export type IAutoMovieProductionLipSyncJoin =
  | IAutoMovieProductionLipSyncJoin.IAvailable
  | IAutoMovieProductionLipSyncJoin.INotRun;

/** Named shapes of `IAutoMovieProductionLipSyncJoin`. */
export namespace IAutoMovieProductionLipSyncJoin {
  /** The success variant of `IAutoMovieProductionLipSyncJoin`. */
  export interface IAvailable {
    /**
     * Binding and timing are available; this status does not prove actor
     * application.
     */
    success: true;

    /** Actor id resolved from the authored speaker. */
    actor: string;

    /** Mouth movement follows visual emission, not delayed audio arrival. */
    timing: "emission";

    /** Preserve authored emotion outside the mouth target. */
    composition: "mouth-layer-over-authored-expression";
  }

  /**
   * The `success: false` variant of `IAutoMovieProductionLipSyncJoin`: no join
   * was made.
   */
  export interface INotRun {
    /** Lip-sync could not be joined. */
    success: false;

    /** Exact missing or ambiguous join fact. */
    reason:
      | "speaker-not-declared"
      | "speaker-actor-not-found"
      | "speaker-actor-ambiguous";
  }
}
