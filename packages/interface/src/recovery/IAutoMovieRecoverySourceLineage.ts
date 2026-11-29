/**
 * Source face provenance and publication state for one original raw contour at
 * a physical station.
 */
export interface IAutoMovieRecoverySourceLineage {
  /** Signed registered plane coordinate of the observation, in millimetres. */
  readonly coordinateMm: number;

  /**
   * Original ordinal in the raw cut population, before fitting succeeds or
   * fails.
   */
  readonly contourIndex: number;

  /**
   * Broad original source face IDs supporting the cut points by edge or vertex
   * incidence.
   */
  readonly sourceTriangleIds: readonly number[];

  /** Optional original triangles that actually emitted contour segments. */
  readonly exactSourceTriangleIds?: readonly number[];

  /**
   * Outcome selecting a saved closed loop, saved open fit, degenerate
   * observation or failed fit.
   */
  readonly publication:
    | IAutoMovieRecoverySourceLineage.IPublicationClosed
    | IAutoMovieRecoverySourceLineage.IPublicationOpen
    | IAutoMovieRecoverySourceLineage.IPublicationDegenerate
    | IAutoMovieRecoverySourceLineage.IPublicationFailed;
}

/** Named shapes of `IAutoMovieRecoverySourceLineage`. */
export namespace IAutoMovieRecoverySourceLineage {
  /**
   * The `type: "closed"` success variant of `publication` of
   * `IAutoMovieRecoverySourceLineage`.
   */
  export interface IPublicationClosed {
    /** Fitter published a closed loop in the associated section. */
    success: true;
    /** Discriminant: a closed loop was published. */
    type: "closed";
    /** Index of the published closed loop in the section's loop array. */
    loopIndex: number;
    /** Stored name of the published closed cubic curve. */
    curveName: string;
  }

  /**
   * The `type: "open"` success variant of `publication` of
   * `IAutoMovieRecoverySourceLineage`.
   */
  export interface IPublicationOpen {
    /** Fitter published an open fit in the station report. */
    success: true;
    /** Discriminant: an open fit was published. */
    type: "open";
    /** Index of this fit in the report's open array. */
    reportIndex: number;
    /** Stored name of the published open cubic curve. */
    curveName: string;
  }

  /**
   * The `type: "degenerate"` failure variant of `publication` of
   * `IAutoMovieRecoverySourceLineage`.
   */
  export interface IPublicationDegenerate {
    /** The raw observation had insufficient points for its corresponding curve. */
    success: false;
    /** Discriminant: the observation had too few points to fit. */
    type: "degenerate";
  }

  /**
   * The `type: "failed"` failure variant of `publication` of
   * `IAutoMovieRecoverySourceLineage`.
   */
  export interface IPublicationFailed {
    /** The raw contour's fit was attempted and failed. */
    success: false;
    /** Discriminant: the attempted fit failed. */
    type: "failed";
    /** Observed cause of the contour fit failure. */
    diagnostic: string;
  }
}
