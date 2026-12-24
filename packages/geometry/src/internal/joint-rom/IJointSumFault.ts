/** One shared limit that a pose passes, in degrees. */
export interface IJointSumFault {
  /** Index of the limit in its list. */
  limit: number;

  /** The weighted sum the pose has. */
  actual: number;

  /** The bound it passes. */
  bound: number;

  /** How far it passes that bound, above zero. */
  excess: number;
}
