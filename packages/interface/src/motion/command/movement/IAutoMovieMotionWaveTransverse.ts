/**
 * A side-to-side wave that grows along the body, as a fish or an eel swims.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionWaveTransverse {
  /** A transverse wave. */
  readonly type: "transverse";

  /**
   * The midline's amplitude at the head and at each link's end, metres,
   * nonnegative: one more than the links.
   */
  readonly amplitudes: readonly number[];
}
