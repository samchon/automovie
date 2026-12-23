/** Fit-local use of the internal lagged numerical curvature option. */
export interface IAutoMovieRecoveryCurvatureReport {
  /** All requested existing models, including terminal checks. */
  models: number;

  /** Models using GN because the latest accepted update supplied no seed. */
  noSeed: number;

  /** Seeded models whose full optional curvature was tried. */
  attempted: number;

  /** Models returning a complete optional numerical factor/row pair. */
  supported: number;

  /** Attempted models with pre-return optional arithmetic refusal. */
  refused: number;

  /**
   * Latest model's reason; null denotes supported numerical use, not normal
   * convergence.
   */
  latestReason:
    | "no-seed"
    | "local-formation"
    | "point-pivot"
    | "camera-pivot"
    | "row-whitening"
    | null;
}
