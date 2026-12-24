import type { IAutoMovieHumanEyeGlobe } from "@automovie/interface";

/**
 * Mean eyeball of adults, in millimetres.
 *
 * - `radial`: half the mean of the transverse 24.16/24.32 and vertical
 *   23.80/23.75 globe diameters (Bekerman 2014, Table 1, CT, n = 250).
 * - `axialLength`: corneal apex to posterior pole, 23.48 (Chen 2016,
 *   IOLMaster, n = 1015).
 * - `cornealRadius`: 337.5 / 44.20 D = 7.64 (Chen 2016, keratometric
 *   index 1.3375).
 * - `limbusRadius`: half the horizontal visible iris diameter, 11.7 mm
 *   (white-to-white, Rüfer et al. 2005, J Cataract Refract Surg
 *   31(1):107-112: 11.71 +/- 0.42), relayed.
 * - `pupilRadius`: a 4 mm pupil, usual in indoor light between the photopic
 *   3 mm and the dark-adapted 7 mm (Watson and Yellott 2012, J Vis 12(10):12).
 */
export const HUMAN_EYE_GLOBE_MEAN: IAutoMovieHumanEyeGlobe.IDimensions = {
  radial: 12.0,
  axialLength: 23.48,
  cornealRadius: 7.64,
  limbusRadius: 5.85,
  pupilRadius: 2.0,
};
