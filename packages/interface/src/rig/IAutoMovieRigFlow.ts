/** How a fluid that streams past pushes a link. */
export interface IAutoMovieRigFlow {
  /**
   * Push on a face that meets the stream squarely, as a multiple of
   * `½ density speed² area`.
   *
   * @minimum 0
   */
  readonly face: number;

  /**
   * The same for its round solids. Absent, it follows from their size, the speed
   * and the viscosity.
   *
   * @minimum 0
   */
  readonly round?: number;

  /** Whether its own spin lifts it. Absent, it does. */
  readonly spin?: boolean;
}
