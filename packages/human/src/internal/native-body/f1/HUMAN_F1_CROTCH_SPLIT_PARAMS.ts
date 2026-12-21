import type { IHumanCrotchSplitParams } from "../../trunk-connections/crotch-split/IHumanCrotchSplitParams";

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
 * - Match the 416 phases in the adjacent trunk row. At the narrow posterior
 *   fork a coarser row can connect across the median and tilt a face out
 *   of the fold. Use 32 rows across the saddle for the shorter phase pitch.
 *   The receiving rail extends 6 mm into the leg and the groin layer pitch
 *   below 130 mm is 1.5 mm (`ESTIMATE`).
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
  thighColumns: 416,
  bandRows: 32,
  legRailMm: 6,
  groinFineStationMm: 130,
  groinLayerMm: 1.5,
};
