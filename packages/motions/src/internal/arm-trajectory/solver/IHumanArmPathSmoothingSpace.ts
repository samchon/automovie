/**
 * The space a path lies in, as the simplifier reads it.
 */
export interface IHumanArmPathSmoothingSpace {
  /**
   * The metric (`StateSpace::distance`).
   */
  distance: (a: readonly number[], b: readonly number[]) => number;

  /**
   * The state a ratio of the way from one to another (`interpolate`).
   */
  interpolate: (
    a: readonly number[],
    b: readonly number[],
  ) => (u: number) => number[];

  /**
   * Whether the straight motion between two states is valid (`checkMotion`).
   */
  checkMotion: (a: readonly number[], b: readonly number[]) => boolean;
}
