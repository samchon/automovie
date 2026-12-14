import type { IHumanCrotchSplitParams } from "../../internal/trunk-connections/crotch-split/IHumanCrotchSplitParams";

/**
 * F1 specimen parameter preset for the pelvic-to-thigh crotch saddle split
 * (`Own` / `ESTIMATE` in `f1-rules.md`).
 *
 * Basis and provenance:
 * - Perineal seam arrangement follows HM08's midsagittal strip (`Source`),
 *   with F1 arch depths 3.5 / 4.5 / 3.5 mm over 13 / 26.5 / 41 mm along the
 *   56.7 mm AP fork chord and 1.2 rad fork corner rounding (`Own`).
 * - Upper outer-thigh host-cut peak rise of 18 mm (`ESTIMATE`) closely matches
 *   the original split's 16.56 mm mean cross span while leaving fork endpoints
 *   and first two phase derivatives fixed via `sin^4`.
 * - 288 thigh columns (~2 mm spacing on F1's 565 mm thigh girth), 16 band rows
 *   (cutting the quintic-Hermite O(h^2) anterior/perineal seam dihedral crease
 *   by (15/7)^2 = 4.59x vs 8 rows: 31.3 deg -> 6.8 deg), 6 mm receiving rail
 *   into the leg, and 1.5 mm groin layering below 130 mm are F1 tessellation
 *   and boundary estimates (`ESTIMATE`).
 *
 * Provisional status: single-specimen calibrated starting preset to be
 * superseded by population pelvic-arch and inguinal-fold laws.
 */
export const HUMAN_F1_CROTCH_SPLIT_PARAMS: IHumanCrotchSplitParams = {
  profile: {
    knots: [
      { alongM: 0.013, depthM: 0.0035 },
      { alongM: 0.0265, depthM: 0.0045 },
      { alongM: 0.041, depthM: 0.0035 },
    ],
    corner: 1.2,
  },
  hostCutRiseMm: 18,
  hostCutOriginPhaseRad: 0,
  thighColumns: 288,
  bandRows: 16,
  legRailMm: 6,
  groinFineStationMm: 130,
  groinLayerMm: 1.5,
};
