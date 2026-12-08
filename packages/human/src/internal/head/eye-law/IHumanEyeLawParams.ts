/**
 * Injectable population contour and biometry parameters for the level-frame
 * palpebral margin and globe-clearance eyelid law.
 *
 * Provisional limitations:
 * - Published radial profiles (`upperRadialProfile`, `lowerRadialProfile`)
 *   derive from distinct East Asian cohorts (Shin et al. 2025; PMC11179404)
 *   and represent single-population contour shapes.
 * - `medialCanthusDropMm` (van den Bosch et al. 1999) derives from a Dutch
 *   cohort; assuming the pupil sits midway horizontally between the canthi is
 *   an uncalibrated modelling approximation (`ESTIMATE`).
 */
export interface IHumanEyeLawParams {
  /** Medial canthus vertical drop below pupil centre, mm (`Source`: van den Bosch et al. 1999). */
  readonly medialCanthusDropMm: number;
  /** Upper margin radial distances from pupil centre every 15 deg from 0 (nasal) to 180 (temporal), 13 samples. */
  readonly upperRadialProfile: readonly number[];
  /** Lower margin radial distances from pupil centre every 15 deg from 195 (temporal) to 345 (nasal), 11 samples. */
  readonly lowerRadialProfile: readonly number[];
  /** Default eyeball radius when subject biometry is absent, mm. */
  readonly defaultGlobeRadiusMm: number;
  /** Default upper-eyelid full thickness over the tarsus, mm. */
  readonly defaultUpperLidThicknessMm: number;
}
