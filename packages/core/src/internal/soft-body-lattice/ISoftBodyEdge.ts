/** One lattice edge of a particle. */
export interface ISoftBodyEdge {
  /** Its place among `SOFT_BODY_NEIGHBOURS`. */
  at: number;

  /** Its place among the lattice's rest lengths and multipliers. */
  slot: number;

  /** The particle at its other end. */
  other: number;

  /** Its rest length, metres. */
  rest: number;

  /** Its family: structural, shear or bending. */
  family: 0 | 1 | 2;
}
