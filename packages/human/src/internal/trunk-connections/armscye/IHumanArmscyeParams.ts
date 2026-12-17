import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Injectable parameters controlling armscye shoulder-to-trunk contact loop
 * extraction, periodic Gaussian fairing, dividing landmark surface, and native
 * fallback port enclosure.
 *
 * Mathematical and anatomical basis:
 * - Four ISO 8559-1 shoulder/axilla landmarks in the thorax frame (superior
 *   shoulder point, anterior/posterior axillary fold points, and axillary apex)
 *   define the spherical-sector dividing surface about the glenohumeral joint
 *   (`Derived` landmark surface from `Own` landmark coordinates).
 * - Radial depth sign-change bracketing and bisection locate the transverse
 *   arm/trunk intersection around `ringMm` (within `nearMm`) or outermost exit
 *   along the arm's station lines (`Derived`).
 * - Periodic Gaussian circular convolution with angular standard deviation
 *   `fairingSigmaRad` suppresses grazing-intersection weave over the deltoid
 *   cap (`ESTIMATE` fairing bandwidth).
 * - `contactPortMarginMm` supplies the radial enclosure margin when a traced
 *   merge contact turns back in arm phase and falls back to an exact port
 *   (`ESTIMATE`).
 *
 * Provisional status: thorax-local landmarks, search ring/window, fairing
 * bandwidth, and port enclosure margin are single-specimen priors (`Own` /
 * `ESTIMATE`) until anthropometric shoulder-fold laws place them across people.
 */
export interface IHumanArmscyeParams {
  /** Default arm-path root ring station about which contact crossings are sought, mm. */
  readonly ringMm: number;
  /**
   * Default half-width around `ringMm` searched for wall crossings, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly nearMm: number;
  /**
   * Distance the arm family is carried proximal of its first knot, mm (non-negative).
   *
   * @minimum 0
   */
  readonly carriedMm: number;
  /** Uniform angular phases sampled around the arm ring (integer >= 16). */
  readonly phases: number;
  /**
   * Periodic Gaussian fairing standard deviation around the arm phase, radians (non-negative; 0 disables fairing).
   *
   * @minimum 0
   */
  readonly fairingSigmaRad: number;
  /**
   * Radial bracket search step along arm station for ring rule, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly bracketStepMm: number;
  /**
   * Forward scan step along arm station for outermost rule, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly outermostStepMm: number;
  /** Bisection refinement iterations per crossing bracket (integer >= 1). */
  readonly bisectionIterations: number;
  /**
   * Radial enclosure margin for fallback contact port when merge contact reverses, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly contactPortMarginMm: number;
  /** Four armscye dividing landmarks in the thorax frame, mm (shoulder, front fold, back fold, axilla apex). */
  readonly landmarksThoraxMm: readonly AutoMovieVector3Tuple[];
}
