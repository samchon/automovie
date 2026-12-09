/**
 * Solved starting station for a half-ellipsoid distal tip dome closure.
 */
export interface IHumanTipDomeStart {
  /** Station where the distal dome cap begins along the part path, mm. */
  readonly from: number;
  /**
   * True when the part is shorter than the requested dome proportion allows,
   * holding `from` at the earliest admissible station `least`.
   */
  readonly held: boolean;
}
