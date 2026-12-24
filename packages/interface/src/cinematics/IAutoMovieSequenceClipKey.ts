/** Coverage of a clip at one moment. */
export interface IAutoMovieSequenceClipKey {
  /**
   * Production seconds after the start of the clip, increasing from key to key.
   *
   * @minimum 0
   */
  readonly at: number;
  /**
   * Share of the picture under the clip that it covers.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly weight: number;
}
