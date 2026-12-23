import type { IAutoMovieLoftSectionPhase } from "./IAutoMovieLoftSectionPhase";

/**
 * Local [u, v] section point with all partial derivatives through total order
 * two. Station is in millimetres and phase in radians, or in another clock the
 * section's owner states, such as the unit coordinate of a profile piece.
 *
 * Every section reader returns this shape after coordinate conversion and
 * before world placement.
 */
export interface IAutoMovieLoftSectionJet extends IAutoMovieLoftSectionPhase {
  /** First station partial of [u, v], millimetres per millimetre. */
  s: [number, number];

  /** Second station partial of [u, v], inverse millimetres. */
  ss: [number, number];

  /** Mixed station-phase partial of [u, v], inverse radians. */
  st: [number, number];
}
