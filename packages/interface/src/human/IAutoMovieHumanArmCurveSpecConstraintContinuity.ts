/** The `kind: "continuity"` variant of `IConstraint`. */
export interface IAutoMovieHumanArmCurveSpecConstraintContinuity {
  /**
   * The open curve shares the neighbour's position and tangent where they
   * meet.
   */
  kind: "continuity";
  /** Identity of the adjacent curve whose boundary jet must agree. */
  neighbour: string;
  /** Required boundary agreement: 0 for position, 1 for tangent direction. */
  order: 0 | 1;
}
