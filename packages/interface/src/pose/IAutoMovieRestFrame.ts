import type { IAutoMovieAxisFrame } from "./IAutoMovieAxisFrame";

/**
 * Optional degree-valued rest mappings for the three anatomical axes. An absent
 * axis uses sign one and zero neutral in conversion.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
export interface IAutoMovieRestFrame {
  /** Rest-frame mapping for the flexion axis. */
  flexion?: IAutoMovieAxisFrame;

  /** Rest-frame mapping for the abduction axis. */
  abduction?: IAutoMovieAxisFrame;

  /** Rest-frame mapping for the twist axis. */
  twist?: IAutoMovieAxisFrame;
}
