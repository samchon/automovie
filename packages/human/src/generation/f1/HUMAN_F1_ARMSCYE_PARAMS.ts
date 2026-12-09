import type { IHumanArmscyeParams } from "../../internal/trunk-connections/armscye/IHumanArmscyeParams";

/**
 * F1 specimen parameter preset for armscye shoulder contact loop extraction,
 * dividing landmark surface, and fallback port enclosure (`Own` / `ESTIMATE`
 * in `f1-rules.md` and `docs/techniques/armscye-join.md`).
 *
 * Basis and provenance:
 * - `ringMm = 31` (`Own`): 1 mm proximal of F1's first arm knot (32 mm, 2 mm
 *   lateral of the armpit sagittal plane).
 * - `nearMm = 8` (`ESTIMATE`): F1 wall crossings lie in `[26.4, 35.8]` mm
 *   (within 4.8 mm of ring 31); 8 mm excludes anterior re-entry 11 mm inward.
 * - `carriedMm = 22` (`ESTIMATE`): carries arm face 16 mm past deepest crossing.
 * - `fairingSigmaRad = 15 deg` (`ESTIMATE`): averages out 0.5 mm grazing weave
 *   jitter over F1's deltoid cap.
 * - `contactPortMarginMm = 4` (`ESTIMATE`): radial enclosure around traced
 *   contact when native merge falls back to an exact shoulder port.
 * - `landmarksThoraxMm` (`Own`): F1 shoulder point, anterior/posterior axillary
 *   fold points, and axillary apex in thorax local frame, mm.
 *
 * Provisional status: single-specimen calibrated preset; replace once
 * anthropometric shoulder-fold landmark laws derive these per subject.
 */
export const HUMAN_F1_ARMSCYE_PARAMS: IHumanArmscyeParams = {
  ringMm: 31,
  nearMm: 8,
  carriedMm: 22,
  phases: 360,
  fairingSigmaRad: (15 * Math.PI) / 180,
  bracketStepMm: 0.25,
  outermostStepMm: 0.5,
  bisectionIterations: 40,
  contactPortMarginMm: 4,
  landmarksThoraxMm: [
    [-59.46, -8.85, 142.22],
    [-19.76, -109.62, 156.58],
    [-105.96, -109.42, 161.62],
    [-65.15, -139.0, 148.03],
  ],
};
