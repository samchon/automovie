import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_LEG_SITES_ANKLE_ON_MALLEOLUS } from "../../internal/calibration/leg-sites/HUMAN_LEG_SITES_ANKLE_ON_MALLEOLUS";
import { HUMAN_LEG_SITES_CALF_SHARE } from "../../internal/calibration/leg-sites/HUMAN_LEG_SITES_CALF_SHARE";
import { HUMAN_LEG_SITES_THIGH_DEPTH_ON_THIGH } from "../../internal/calibration/leg-sites/HUMAN_LEG_SITES_THIGH_DEPTH_ON_THIGH";
import { humanLegSitesAnkle } from "../../internal/calibration/leg-sites/humanLegSitesAnkle";
import { humanLegSitesCalf } from "../../internal/calibration/leg-sites/humanLegSitesCalf";
import { humanLegSitesThighDepth } from "../../internal/calibration/leg-sites/humanLegSitesThighDepth";

/**
 * The leg's surveyed sites and depth: where the calf's greatest girth stands,
 * where the ankle's least girth stands (a reference estimate,
 * {@link ANKLE_ON_MALLEOLUS}) and the thigh's depth at its tape site.
 *
 * Calf site: ANSUR 1988 (Gordon et al. 1989; 2,208 women and 1,774 men)
 * takes the calf height, the floor to the level of the calf circumference
 * (the ISO 8559-1 5.3.24 site), with the lateral malleolus and mid-patella
 * heights on the same subjects: the calf's level stands at {@link CALF_SHARE}
 * of the way from the lateral malleolus up to mid-patella
 * (`test_human_survey_calf_site`).
 *
 * Thigh depth: the thigh clearance, the one limb depth the surveys take,
 * sitting with the thigh horizontal, from the seat to the thigh's highest
 * point (ANSUR 1988 `THIGH_CLEARANCE`), on the proximal thigh girth just below
 * the gluteal furrow (`THIGH_CIRC-PROXIMAL`, the Human's `thighCircumference`):
 * {@link THIGH_DEPTH_ON_THIGH} (`test_human_survey_thigh_depth`). Its limit:
 * the thigh rests on the seat, so the reading is the seated, compressed depth,
 * 0.862 and 0.887 of the depth a circle of the same girth would have.
 */
export namespace AutoMovieHumanLegSites {
  /** The calf level's share of the lateral malleolus to mid-patella span, women and men: 0.6414 (SD 0.0345) and 0.6537 (0.0269). */
  export const CALF_SHARE = HUMAN_LEG_SITES_CALF_SHARE;

  /** Thigh clearance on the proximal thigh girth, women and men, mm: R2 0.66 and 0.74, residual SD 7.0 and 6.4 mm. */
  export const THIGH_DEPTH_ON_THIGH = HUMAN_LEG_SITES_THIGH_DEPTH_ON_THIGH;

  /**
   * The calf's greatest girth's height.
   *
   * @param measures A person's resolved measures, for the sex.
   * @param malleolus Lateral malleolus height, mm.
   * @param patella Mid-patella height, mm.
   * @returns The calf level above the floor, mm.
   */
  export function calf(
    measures: IAutoMovieHumanBodyMeasures,
    malleolus: number,
    patella: number,
  ): number {
    return humanLegSitesCalf(measures, malleolus, patella);
  }

  /**
   * The thigh's depth at its tape site, seated and compressed as the survey
   * takes it.
   *
   * @param measures A person's resolved measures: the sex and the thigh girth.
   * @returns The thigh's depth, mm.
   */
  export function thighDepth(measures: IAutoMovieHumanBodyMeasures): number {
    return humanLegSitesThighDepth(measures);
  }

  /**
   * The ankle's least girth above the floor per lateral malleolus height (ISO
   * 8559-1 5.3.26, the minimum leg girth above the malleoli). Estimated from
   * the private reference set; no published source found:
   * `test_human_estimate_sites` reads 1.913 (SD 0.138) on eight legs of four
   * people, 0.0747 (SD 0.0057) of stature.
   */
  export const ANKLE_ON_MALLEOLUS = HUMAN_LEG_SITES_ANKLE_ON_MALLEOLUS;

  /**
   * The ankle's least girth's height.
   *
   * @param malleolus Lateral malleolus height, mm.
   * @returns The least girth's level above the floor, mm.
   */
  export function ankle(malleolus: number): number {
    return humanLegSitesAnkle(malleolus);
  }
}
