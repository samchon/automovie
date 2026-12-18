/** Hirose's serpenoid curve, as a snake undulates over ground. */
export interface IAutoMovieMotionWaveSerpenoid {
  /** A serpenoid curve. */
  readonly type: "serpenoid";

  /** The greatest angle from the line ahead, degrees. */
  readonly winding: number;

  /** A steady curvature that turns the chain, one over metres; 0 when absent. */
  readonly bias?: number;
}
