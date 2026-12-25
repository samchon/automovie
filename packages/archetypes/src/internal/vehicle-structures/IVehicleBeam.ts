import type { IAutoMovieColor } from "@automovie/interface";

/** The beam of one head lamp. */
export interface IVehicleBeam {
  /** Linear colour of its light and of the lit lens; a warm white when absent. */
  color?: Pick<IAutoMovieColor, "r" | "g" | "b">;

  /** Luminous intensity at its middle, candela. */
  intensity: number;

  /** Metres beyond which it lights nothing. */
  range: number;

  /** Half of its whole angle and of the part that is fully lit, degrees. */
  cone: number;
  full: number;
}
