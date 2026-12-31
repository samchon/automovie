/** The first obstacle is bracketed on the camera path. */
export interface IAutoMovieCompilerFilmHit {
  readonly type: "hit";
  readonly obstacle: string;
  /**
   * Last certified clear fraction.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly safeFraction: number;
  /**
   * Physics could not certify clearance at the unsafe fraction. The hit still
   * blocks travel. At an unresolved origin no prefix is certified clear.
   */
  readonly undecided?: true;
  /**
   * First unsafe fraction, at or after the clear fraction.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly unsafeFraction: number;
}
