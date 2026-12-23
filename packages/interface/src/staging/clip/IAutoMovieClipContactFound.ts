/** Times of a touch that are found where a point is near and slow. */
export interface IAutoMovieClipContactFound {
  /** The variant. */
  readonly type: "found";

  /**
   * Greatest speed against the support, metres per second.
   *
   * @exclusiveMinimum 0
   */
  readonly speed: number;

  /**
   * Greatest distance from it, metres.
   *
   * @minimum 0
   */
  readonly distance: number;

  /**
   * Seconds that it may be off without ending.
   *
   * @minimum 0
   */
  readonly gap: number;

  /**
   * Least seconds that count.
   *
   * @minimum 0
   */
  readonly least: number;
}
