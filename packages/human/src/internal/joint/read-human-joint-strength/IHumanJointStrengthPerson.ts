/**
 * Inputs to the adult stock joint-strength model. The profile uses the
 * person's sex to select the regression coefficients and supplies stature in
 * metres and mass in kilograms. Use the same body's mass for segment
 * distribution and strength when building a profile.
 */
export interface IHumanJointStrengthPerson {
  /**
   * Selects the male regression when true and the female regression when
   * false. The hip torque measurements that scale with mass share their
   * coefficient across both branches.
   */
  male: boolean;
  /** Stature in metres for the torque regressions that use height. */
  height: number;
  /**
   * Body mass in kilograms for the regression terms and the per-kilogram hip
   * torque values.
   */
  mass: number;

  /**
   * Age in completed years, or none where nobody stated it. The arm then takes the mean
   * age of the survey of its other defaults, and the leg its youngest measured group.
   */
  age?: number | undefined;
}
