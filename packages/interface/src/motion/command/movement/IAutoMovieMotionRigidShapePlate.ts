/** A thin plate the air carries, with +X its chord and +Y its face normal. */
export interface IAutoMovieMotionRigidShapePlate {
  /** A plate in air. */
  readonly type: "plate";

  /**
   * Chord, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly chord: number;

  /**
   * Metres, smaller than the chord.
   *
   * @exclusiveMinimum 0
   */
  readonly thickness: number;

  /** Kilograms per cubic metre, above standard air density. */
  readonly density: number;

  /** Turning speed about its +Z as it is let go, degrees per second. */
  readonly turning: number;
}
