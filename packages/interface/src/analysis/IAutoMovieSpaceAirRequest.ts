import type { IAutoMovieAnalysisTarget } from "./IAutoMovieAnalysisTarget";

/**
 * Everything one ventilation study is configured with.
 *
 * `analyzeSpaceAir` throws on a blank id, subject or revision, a non-positive
 * volume, a negative flow, a non-integer or negative occupancy, a negative
 * carbon dioxide input, or a malformed target. A null flow makes every
 * ventilation metric a gap; a zero flow gives a zero air change rate and a
 * steady-state carbon dioxide gap.
 */
export interface IAutoMovieSpaceAirRequest {
  /** Stable run identity; non-blank. */
  id: string;

  /** Logical space being ventilated; non-blank. */
  subject: string;

  /** Design revision being read; non-blank. */
  inputRevision: string;

  /** Space volume in m^3; strictly positive. */
  volume: number;

  /**
   * Mechanical outdoor-air supply in m^3/s, at or above zero, or null when none
   * is declared.
   */
  supplyFlow: number | null;

  /**
   * Occupants the space is designed for; a whole number at or above zero, where
   * zero makes the per-person rate a gap.
   */
  occupants: number;

  /** Carbon dioxide one occupant generates, in m^3/s; at or above zero. */
  occupantCarbonDioxide: number;

  /** Outdoor carbon dioxide concentration in ppm; at or above zero. */
  outdoorCarbonDioxide: number;

  /** Targets the production declares for this study. */
  targets: readonly IAutoMovieAnalysisTarget[];
}
