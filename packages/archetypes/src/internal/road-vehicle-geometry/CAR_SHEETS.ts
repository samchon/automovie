/**
 * Authored sheet thicknesses of a car's body and the flat edges a wheel arch is
 * drawn with, metres unless stated.
 */
export const CAR_SHEETS = {
  /** The side panels. */
  skin: 0.04,

  /** The lining of a wheelhouse. */
  liner: 0.01,

  /** The strip of side panel between a wheel arch and the rear door. */
  lip: 0.03,

  /** The roof. */
  roof: 0.04,

  /** The bumper along the car. */
  bumper: 0.12,

  /** A wheel's hub cap, outside its tyre. */
  cap: 0.01,

  /** Straight edges of an arch's half round, a count. */
  segments: 16,
} as const;
