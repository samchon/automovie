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
   * First unsafe fraction, at or after the clear fraction.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly unsafeFraction: number;
}
