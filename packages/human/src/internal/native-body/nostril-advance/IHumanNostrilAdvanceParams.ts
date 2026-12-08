/**
 * Injectable parameters controlling anterior nostril-cutter translation under
 * nasal depth and breadth caliper changes.
 *
 * Provisional representation: this two-coefficient linear surrogate is an
 * immature approximation calibrated against single-specimen caliper sweeps;
 * future revisions should place the nostril bore directly from realized
 * alar-rim and columella-floor cross-sections.
 */
export interface IHumanNostrilAdvanceParams {
  /** Anterior advance per unit positive coupled caliper growth `max(0, min(depthRatio, breadthRatio) - 1)`, mm. */
  readonly coupledMm: number;
  /** Anterior advance per unit positive depth-over-breadth excess `max(0, depthRatio - breadthRatio)`, mm. */
  readonly excessMm: number;
}
