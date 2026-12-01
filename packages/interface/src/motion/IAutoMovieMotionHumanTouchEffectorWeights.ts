/** Weights of the three anatomical hand axes; the weighted sum is normalized. */
export interface IAutoMovieMotionHumanTouchEffectorWeights {
  /** Weight of the fingers' direction; 0 when absent. */
  readonly fingers?: number;

  /** Weight of the palm's facing; 0 when absent. */
  readonly palm?: number;

  /** Weight of the thumb's direction at rest; 0 when absent. */
  readonly thumb?: number;
}
