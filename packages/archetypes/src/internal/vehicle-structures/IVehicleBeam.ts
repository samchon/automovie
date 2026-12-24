/** The beam of one head lamp. */
export interface IVehicleBeam {
  /** Luminous intensity at its middle, candela. */
  intensity: number;

  /** Metres beyond which it lights nothing. */
  range: number;

  /** Half of its whole angle and of the part that is fully lit, degrees. */
  cone: number;
  full: number;
}
