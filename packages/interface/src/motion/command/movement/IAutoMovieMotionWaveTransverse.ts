/** A side-to-side wave that grows along the body, as a fish or an eel swims. */
export interface IAutoMovieMotionWaveTransverse {
  /** A transverse wave. */
  readonly type: "transverse";

  /**
   * The midline's amplitude at the head and at each link's end, metres,
   * nonnegative: one more than the links.
   */
  readonly amplitudes: readonly number[];
}
