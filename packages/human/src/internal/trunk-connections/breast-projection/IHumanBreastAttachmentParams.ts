/**
 * Injectable parameters controlling chest-wall / breast-mound load sharing
 * when mammary port chords elongate or reverse under tissue changes.
 *
 * Mathematical and anatomical basis:
 * - Severity compares the deepest chord reversal `-min_k reach_k` against
 *   forward chord excess `max_k delta_k - forwardExcessFactor * baseline` and
 *   maps `severity / baseline` through the clamped C2 quintic smootherstep to
 *   obtain sharing fraction `share in [0, 1]` (`ESTIMATE`).
 * - When `share > 0`, mound advance centres residual extrema while clamping
 *   rearward retreat to `rearwardSpanShare` of exposed mound span, and
 *   rearward retreat tapers cubically over the proximal `proximalTaperShare`
 *   of the exposed mound to preserve tip geometry (`Derived` cubic taper with
 *   `ESTIMATE` proportions).
 * - The chest-wall relief fades radially over `margin + sharedMarginGrowth * share`,
 *   vanishes inside the discarded footprint (`innerFadeStart`, `innerFadeSpan`),
 *   suppresses positive residuals toward the inframammary fold while retaining
 *   `lowerNegativeRetention * share` for buried negative residuals (`upperCosOffset`,
 *   `upperCosSpan`), and rises over `underbustRiseMm` above the underbust plane
 *   (referencing MPFB2's superior chest-wall cup distribution).
 *
 * Provisional status: all thresholds and fade windows are single-specimen
 * estimates (`ESTIMATE`) calibrated on tissue extremes.
 */
export interface IHumanBreastAttachmentParams {
  /**
   * Baseline-chord multiple above which forward chord elongation triggers shared correction (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly forwardExcessFactor: number;
  /**
   * Maximum rearward mound retreat as a fraction of exposed mound axial span.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly rearwardSpanShare: number;
  /**
   * Additional outer radial fade margin share added proportionally to `share` (non-negative).
   *
   * @minimum 0
   */
  readonly sharedMarginGrowth: number;
  /**
   * Normalized loop radius where the inner-footprint fade begins.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly innerFadeStart: number;
  /**
   * Normalized radial span over which the inner-footprint fade rises from 0 to 1 (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly innerFadeSpan: number;
  /** Cosine offset shifting the superior-inferior fold transition phase. */
  readonly upperCosOffset: number;
  /**
   * Cosine transition span of the superior-inferior fold fade (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly upperCosSpan: number;
  /**
   * Maximum lower-fold retention share for negative (buried) residuals at full sharing.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly lowerNegativeRetention: number;
  /**
   * Axial rise distance above the underbust plane over which the wall relief fades in, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly underbustRiseMm: number;
  /**
   * Proximal fraction of exposed mound span over which rearward retreat tapers cubically.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly proximalTaperShare: number;
  /**
   * Control station pitch for the proximal cubic carry relief, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly proximalPitchMm: number;
}
