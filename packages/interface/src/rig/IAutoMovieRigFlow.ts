/** How a fluid that streams past pushes a link. */
export interface IAutoMovieRigFlow {
  /**
   * Push along the stream as a multiple of `½ density speed² area`, over the area that each solid of
   * the link shows to it. A ball has about 0.4, a cube 1 and an endless strip 2. Absent, 1 is assumed.
   *
   * @minimum 0
   */
  readonly drag?: number;

  /**
   * Push of its own spin across the stream, as a multiple of `density volume speed` times the turning
   * speed across it. A rough ball has about 0.6. Absent, spin lifts nothing.
   *
   * @minimum 0
   */
  readonly lift?: number;

  /**
   * Share of critical damping with which it settles on the surface of a fluid. At 1 it follows the
   * surface without a swing. Absent, a quarter is assumed.
   *
   * @minimum 0
   */
  readonly settles?: number;
}
