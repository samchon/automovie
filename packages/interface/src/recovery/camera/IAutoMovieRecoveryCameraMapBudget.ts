/**
 * Positive safe integer limits of a camera map: all images and matches, linked
 * populations, resection proposals and numerical designs. The relative pose of
 * each view pair has its own budget.
 */
export interface IAutoMovieRecoveryCameraMapBudget {
  /** Maximum total resident pixels across all supplied views. */
  maxPixels: number;

  /**
   * Maximum total directed descriptor comparisons across all unordered view
   * pairs, including both matching directions.
   */
  maxDescriptorPairs: number;

  /**
   * Maximum linked feature components before duplicate-view conflict or
   * geometric filtering.
   */
  maxTracks: number;

  /**
   * Maximum linked view-feature observations before duplicate-view conflict or
   * geometric filtering.
   */
  maxObservations: number;

  /**
   * Maximum three-point resection proposals, including draws that no pose
   * explains.
   */
  maxResectionTrials: number;

  /**
   * Minimum proposals before conditional-confidence stopping, no greater than
   * `maxResectionTrials`.
   */
  minimumResectionTrials: number;

  /** Maximum resection proposals refined because they beat the best so far. */
  maxLocalRefinements: number;

  /**
   * Maximum total accepted and rejected iterations within one local resection
   * fit or joint fit.
   */
  maxRefinementIterations: number;

  /**
   * Maximum scalar entries for any original or augmented linear design and its
   * right basis.
   */
  maxLinearEntries: number;

  /** Maximum cyclic Jacobi sweeps per original-design decomposition. */
  maxSingularSweeps: number;
}
