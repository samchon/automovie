/** The success variant of `IAutoMovieProductionLipSyncJoin`. */
export interface IAutoMovieProductionLipSyncJoinAvailable {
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
