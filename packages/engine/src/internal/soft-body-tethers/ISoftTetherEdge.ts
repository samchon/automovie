/** One surface edge of a particle. */
export interface ISoftTetherEdge {
  /** The particle at its other end. */
  other: number;

  /** Its rest length, metres. */
  rest: number;
}
