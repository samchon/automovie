/**
 * The proportions of the barrel's oval section, whose perimeter is the heart
 * girth.
 *
 * Only their ratio counts, so both take one unit of any size: a measured width
 * and depth, or 1 and 1 for a round barrel.
 */
export interface IQuadrupedProportionsSection {
  /** The width. */
  across: number;

  /** The depth. */
  along: number;
}
