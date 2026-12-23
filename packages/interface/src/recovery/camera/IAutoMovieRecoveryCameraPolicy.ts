/**
 * Explicit feature, robust consensus and relative-pose thresholds for an
 * ordered calibrated camera pair. Residual thresholds use the original pixel
 * charts.
 */
export interface IAutoMovieRecoveryCameraPolicy {
  /**
   * Positive harmonic Harris response threshold, in squared grayscale-byte
   * units.
   *
   * @exclusiveMinimum 0
   */
  minimumCornerResponse: number;

  /**
   * Adaptive spatial suppression's stronger-neighbour factor in (0, 1).
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  suppressionRobustness: number;

  /**
   * Strict nearest-to-second-nearest Euclidean descriptor distance ratio in (0,
   * 1).
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  descriptorDistanceRatio: number;

  /**
   * Positive absolute signed-Sampson inlier threshold in pixels.
   *
   * @exclusiveMinimum 0
   */
  maximumSampsonErrorPx: number;

  /**
   * Conditional all-inlier sampling target in (0, 1).
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  samplingConfidence: number;

  /** Deterministic unsigned 32-bit sampling seed, including zero. */
  samplingSeed: number;

  /**
   * Safe integer minimum accepted epipolar support. Five pairs fix a motion
   * without a check, so six is the least that can confirm one.
   *
   * @minimum 6
   * @type int64
   * @maximum 9007199254740991
   */
  minimumInliers: number;

  /**
   * Minimum final inlier fraction over all tentative matches, in (0, 1].
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  minimumInlierFraction: number;

  /**
   * Positive upper bound on median symmetric point-to-line error in pixels.
   *
   * @exclusiveMinimum 0
   */
  maximumMedianErrorPx: number;

  /**
   * Positive upper bound on the 90th percentile symmetric point-to-line error
   * in pixels.
   *
   * @exclusiveMinimum 0
   */
  maximumP90ErrorPx: number;

  /**
   * Minimum fraction of final inliers positive in both cameras, in (0, 1].
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  minimumPositiveDepthFraction: number;

  /**
   * Positive median calibrated-ray parallax threshold, in radians.
   *
   * @exclusiveMinimum 0
   */
  minimumParallaxRadians: number;

  /**
   * Fraction of final epipolar inliers, in (0, 1], at or above which one plane or
   * one rotation counts as explaining the pair. A plane leaves two camera
   * motions, which are then both followed. A rotation leaves no baseline to
   * measure, and the pair is refused.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  maximumHomographyOverlapFraction: number;

  /**
   * Positive symmetric forward/backward RMS homography transfer threshold in
   * pixels.
   *
   * @exclusiveMinimum 0
   */
  maximumHomographyTransferPx: number;

  /**
   * Positive dimensionless lower bound for the relevant original-design
   * singular ratio.
   *
   * @exclusiveMinimum 0
   */
  minimumDesignSingularRatio: number;

  /**
   * Positive soft-L1 scale in pixels for the fixed-subset signed Sampson
   * objective.
   *
   * @exclusiveMinimum 0
   */
  refinementLossScalePx: number;
}
