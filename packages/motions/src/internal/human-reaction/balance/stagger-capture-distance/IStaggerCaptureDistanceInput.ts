/*
 * Companion types of staggerCaptureDistance.
 */
/**
 * What the capture distance is read from.
 */
export interface IStaggerCaptureDistanceInput {
  /**
   * The pendulum's natural frequency `omega0`, 1/s.
   */
  w: number;
  /**
   * The base's reach from its ankle, metres.
   */
  reach: number;
  /**
   * The longest step, metres.
   */
  longest: number;
  /**
   * A later step's time, seconds.
   */
  step: number;
  /**
   * The first step's time, seconds.
   */
  first: number;
}
