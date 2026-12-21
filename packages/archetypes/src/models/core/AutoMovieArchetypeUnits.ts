/**
 * Converts catalogue measurements to metres, kilograms and radians.
 */
export namespace AutoMovieArchetypeUnits {
  /** Metres per international inch, defined as 0.0254 metres. */
  export const INCH: number = 0.0254;

  /** Metres per international foot, equal to twelve international inches. */
  export const FOOT: number = 12 * INCH;

  /** Kilograms per international avoirdupois pound, defined as 0.45359237. */
  export const POUND: number = 0.45359237;

  /** Kilograms per avoirdupois ounce, equal to one sixteenth of a pound. */
  export const OUNCE: number = POUND / 16;

  /**
   * Newtons per international pound-force (lbf), defined as `POUND * 9.80665`
   * (4.4482216152605 N, NIST SP 811 / ISO 80000-4).
   */
  export const POUND_FORCE: number = POUND * 9.80665;

  /** Metres per millimetre, equal to 0.001. */
  export const MILLIMETRE: number = 0.001;

  /** Metres per centimetre, equal to 0.01. */
  export const CENTIMETRE: number = 0.01;

  /** Radians per degree, equal to pi divided by 180. */
  export const DEGREE: number = Math.PI / 180;
}
