/** One cone row expanded from a side of an original interval row. */
export interface IQuadraticConicSide {
  /** The original interval row. */
  original: number;

  /** +1 for an equality or upper side, -1 for a negated lower side. */
  sign: number;

  /** The cone row's right-hand side. */
  bound: number;
}
