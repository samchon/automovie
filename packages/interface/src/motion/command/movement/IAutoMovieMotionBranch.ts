/** A tapered branch, stalk or blade of grass as a beam. */
export interface IAutoMovieMotionBranch {
  /**
   * Metres.
   *
   * @exclusiveMinimum 0
   */
  readonly length: number;

  /**
   * The radius at its base, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * The radius at its tip, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly tip: number;

  /**
   * Young's modulus, pascals.
   *
   * @exclusiveMinimum 0
   */
  readonly stiffness: number;

  /**
   * Kilograms per cubic metre.
   *
   * @exclusiveMinimum 0
   */
  readonly density: number;

  /**
   * The leaf area it carries, square metres.
   *
   * @minimum 0
   */
  readonly leaves: number;

  /**
   * Drag coefficient across it and its leaves. Absent, 1.
   *
   * @minimum 0
   */
  readonly drag?: number;

  /**
   * The damping ratio.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  readonly damping: number;
}
