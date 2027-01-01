import { UNITS_INCH } from "../../internal/primitives/units/UNITS_INCH";
import { UNITS_FOOT } from "../../internal/primitives/units/UNITS_FOOT";
import { UNITS_POUND } from "../../internal/primitives/units/UNITS_POUND";
import { UNITS_OUNCE } from "../../internal/primitives/units/UNITS_OUNCE";
import { UNITS_POUND_FORCE } from "../../internal/primitives/units/UNITS_POUND_FORCE";
import { UNITS_DEGREE } from "../../internal/primitives/units/UNITS_DEGREE";

/**
 * Converts catalogue measurements to metres, kilograms and radians.
 */
export namespace AutoMovieArchetypeUnits {
  /** Metres per international inch, defined as 0.0254 metres. */
  export const INCH: number = UNITS_INCH;

  /** Metres per international foot, equal to twelve international inches. */
  export const FOOT: number = UNITS_FOOT;

  /** Kilograms per international avoirdupois pound, defined as 0.45359237. */
  export const POUND: number = UNITS_POUND;

  /** Kilograms per avoirdupois ounce, equal to one sixteenth of a pound. */
  export const OUNCE: number = UNITS_OUNCE;

  /**
   * Newtons per international pound-force (lbf), defined as `POUND * 9.80665`
   * (4.4482216152605 N, NIST SP 811 / ISO 80000-4).
   */
  export const POUND_FORCE: number = UNITS_POUND_FORCE;

  /** Metres per millimetre, equal to 0.001. */
  export const MILLIMETRE: number = 0.001;

  /** Metres per centimetre, equal to 0.01. */
  export const CENTIMETRE: number = 0.01;

  /** Radians per degree, equal to pi divided by 180. */
  export const DEGREE: number = UNITS_DEGREE;
}
