/**
 * The barrel's oval section, whose perimeter is the heart girth: its semi-axes
 * as fractions of that girth. A round barrel has `1 / (2 * Math.PI)` for both.
 */
export interface IQuadrupedProportionsSection {
  /** The half width. */
  across: number;

  /** The half depth. */
  along: number;
}
