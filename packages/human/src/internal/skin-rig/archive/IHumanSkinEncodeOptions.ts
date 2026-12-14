/** Options controlling optional payload sections in a prepared skin archive. */
export interface IHumanSkinEncodeOptions {
  /**
   * Include the F64 material-coordinate chart (`coordinates`) used by
   * `coordinate()`, `locate()`, and self-contact region measurement.
   *
   * Defaults to `true`. Set to `false` for draw-only archives that never query
   * material coordinates or surface locations.
   */
  readonly includeCoordinates?: boolean;
}
