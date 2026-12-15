/**
 * Observed material-station interval in millimetres for one surface owner on a
 * realized master mesh (#5154).
 *
 * Skin preparation normalizes per-vertex stations into `[0, 1]` over each
 * owner's surviving realized vertices (`prepareHumanSkin`), which on trimmed
 * or cut faces is a strict subset of the untrimmed analytic family span.
 */
export interface IHumanModeAStationDomain {
  /** Lowest observed material station on this owner, millimetres. */
  readonly minimum: number;

  /** Highest observed material station on this owner, millimetres. */
  readonly maximum: number;
}
