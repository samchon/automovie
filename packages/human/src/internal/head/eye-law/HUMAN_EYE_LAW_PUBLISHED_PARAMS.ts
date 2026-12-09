import { HUMAN_FACE_PRIORS_PUBLISHED } from "../face-priors/HUMAN_FACE_PRIORS_PUBLISHED";
import type { IHumanEyeLawParams } from "./IHumanEyeLawParams";

/**
 * Published population baseline for {@link IHumanEyeLawParams}.
 *
 * Sources and maturity:
 * - `medialCanthusDropMm`: 3.7 mm (SD 1.1), van den Bosch et al. 1999,
 *   *Br J Ophthalmol* 83:347 (`Source`, full text read, 320 Dutch adults).
 * - `upperRadialProfile`: Shin et al. 2025 (*PLOS One* 20(6):e0316714,
 *   40 Korean women aged 20–39, right eye, 15 deg radial samples from 0 to
 *   180 deg, mm; `Source`, normalized to MRD1 at 90 deg).
 * - `lowerRadialProfile`: PMC11179404 (540 healthy Chinese adults, women
 *   aged 20–29, 15 deg radial samples from 195 to 345 deg, mm; `Source`,
 *   normalized to MRD2 at 270 deg).
 * - `defaultGlobeRadiusMm` / `defaultUpperLidThicknessMm`: Van der Walt &
 *   Oettle 2025 (23.4 / 2 mm) and Surve et al. 2018 (1.61 mm; `Source`).
 */
export const HUMAN_EYE_LAW_PUBLISHED_PARAMS: IHumanEyeLawParams = {
  medialCanthusDropMm: 3.7,
  upperRadialProfile: [
    9.12, 7.24, 6.0, 5.23, 4.78, 4.59, 4.62, 4.87, 5.4, 6.28, 7.66, 9.73, 12.15,
  ],
  lowerRadialProfile: [
    7.51, 5.86, 4.78, 4.12, 3.75, 3.58, 3.57, 3.87, 4.5, 5.86, 8.61,
  ],
  defaultGlobeRadiusMm: HUMAN_FACE_PRIORS_PUBLISHED.globeAxialMm / 2,
  defaultUpperLidThicknessMm: HUMAN_FACE_PRIORS_PUBLISHED.upperLidThicknessMm,
};
