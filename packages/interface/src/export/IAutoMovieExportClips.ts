/** Named animations on one editing hierarchy. */
export interface IAutoMovieExportClips {
  /** Evaluation mode. */
  readonly type: "clips";

  /**
   * Distinct output names in delivery order.
   *
   * @minItems 1
   */
  readonly clips: readonly IAutoMovieExportClips.IClip[];
}

export namespace IAutoMovieExportClips {
  /** A positive span in the bound evaluation's clock. */
  export interface IClip {
    /** Bound evaluation ID. */
    readonly id: string;

    /** Output ID, defaulting to the binding ID. Name repeated spans separately. */
    readonly name?: string;

    /**
     * First sample in seconds.
     *
     * @minimum 0
     */
    readonly start: number;

    /**
     * Terminal sample in seconds, greater than start.
     *
     * @exclusiveMinimum 0
     */
    readonly end: number;
  }
}
