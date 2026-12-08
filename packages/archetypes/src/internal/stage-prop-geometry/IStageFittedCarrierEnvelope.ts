/**
 * The axis-aligned envelope read from the generated padded foam parts.
 */
export interface IStageFittedCarrierEnvelope {
  /**
   * Leading cap's furthest extent along the display's +Y.
   */
  tip: number;
  /**
   * Crossguard's furthest extent along the display's +Y.
   */
  guardTop: number;
  /**
   * Greatest perpendicular radius of the cap and shaft.
   */
  radius: number;
}
