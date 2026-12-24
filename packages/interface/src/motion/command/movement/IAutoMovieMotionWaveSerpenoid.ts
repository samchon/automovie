/**
 * Hirose's serpenoid curve, as a snake undulates over ground.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionWaveSerpenoid {
  /** A serpenoid curve. */
  readonly type: "serpenoid";

  /** The greatest angle from the line ahead, degrees. */
  readonly winding: number;

  /** A steady curvature that turns the chain, one over metres; 0 when absent. */
  readonly bias?: number;
}
