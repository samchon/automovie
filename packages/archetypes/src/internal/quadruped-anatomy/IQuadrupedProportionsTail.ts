/**
 * The tail: its bar's radius and its tip below and behind its root, fractions
 * of the height at the withers, and its root up and back from the
 * hindquarters' rounded end's centre, a fraction of the barrel's radius.
 */
export interface IQuadrupedProportionsTail {
  /** The tail bar's radius. */
  radius: number;

  /** The tip below the root. */
  drop: number;

  /** The tip behind the root. */
  back: number;

  /**
   * The root up and back from the hindquarters' rounded end's centre, a
   * fraction of the barrel's radius.
   */
  dock: number;
}
