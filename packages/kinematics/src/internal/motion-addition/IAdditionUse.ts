/** A coordinate that an addition changes. */
export interface IAdditionUse {
  /** Number of the body. */
  readonly body: number;

  /** Number of the coordinate in the body's rig. */
  readonly coordinate: number;

  /** Units of the coordinate at a law of 1. */
  readonly weight: number;

  /** Seconds by which it follows the law. */
  readonly delay: number;
}
