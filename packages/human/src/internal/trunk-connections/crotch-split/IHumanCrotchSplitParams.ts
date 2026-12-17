import type { IHumanCrotchProfile } from "./IHumanCrotchProfile";

/**
 * Injectable parameters defining the pelvic-to-thigh saddle split: perineal
 * midsagittal arch profile, upper outer-thigh `sin^4` boundary rise, and
 * band tessellation settings.
 *
 * Mathematical and anatomical basis:
 * - The midsagittal perineal seam follows HM08's strip topology (`Source`:
 *   MakeHuman/MPFB2 `base.obj`) with longitudinal arch knots `(alongM, depthM)`
 *   and fork-rounding clock span `corner`.
 * - The outer thigh upper boundary rises along the trunk host station by
 *   `h(theta) = hostCutRiseMm * sin^4(theta - hostCutOriginPhaseRad)`, which
 *   vanishes through third order at both anterior (`originPhase`) and posterior
 *   (`originPhase + pi`) forks so fork positions and first two phase
 *   derivatives stay identical to the trunk's original end ring (`Derived`).
 *
 * Provisional status: numeric arch knots, corner span, and peak rise are
 * single-specimen priors (`Own` / `ESTIMATE`) until multi-subject pelvic
 * imaging calibrates perineal arch depth and gluteal-fold rise.
 */
export interface IHumanCrotchSplitParams {
  /** Reference midsagittal perineal seam arch profile in metres and radians. */
  readonly profile: IHumanCrotchProfile;
  /**
   * Peak upper-thigh host-cut rise along the trunk station at lateral mid-thigh, mm (non-negative).
   *
   * @minimum 0
   */
  readonly hostCutRiseMm: number;
  /** Anterior fork phase origin on the trunk chart, radians. */
  readonly hostCutOriginPhaseRad: number;
  /**
   * Columns around each thigh band (positive integer).
   *
   * @exclusiveMinimum 0
   */
  readonly thighColumns: number;
  /**
   * Rows across each thigh band (positive integer).
   *
   * @exclusiveMinimum 0
   */
  readonly bandRows: number;
  /**
   * Receiving rail distance into each leg family from its first knot, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly legRailMm: number;
  /** Trunk station below which finer inguinal-crease layering applies, mm. */
  readonly groinFineStationMm: number;
  /**
   * Finer station layer spacing below `groinFineStationMm`, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly groinLayerMm: number;
}
