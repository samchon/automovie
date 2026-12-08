/**
 * Subject-specific palpebral fissure dimensions in the level frontal eye frame,
 * millimetres and degrees.
 */
export interface IHumanEyeLawInput {
  /** Palpebral fissure length, endocanthion to exocanthion, mm. */
  readonly length: number;
  /** Upper lid margin elevation above pupil centre at rest (MRD1), mm. */
  readonly above: number;
  /** Lower lid margin depression below pupil centre at rest (MRD2), mm. */
  readonly below: number;
  /** Canthal tilt: elevation of exocanthion over endocanthion, degrees. */
  readonly tilt: number;
  /**
   * Optional subject-specific upper margin radial profile every 15 degrees from
   * 0 (nasal) to 180 (temporal), 13 positive values in any consistent unit.
   */
  readonly upperProfile?: readonly number[];
  /**
   * Optional subject-specific lower margin radial profile every 15 degrees from
   * 195 (temporal) to 345 (nasal), 11 positive values in any consistent unit.
   */
  readonly lowerProfile?: readonly number[];
}
