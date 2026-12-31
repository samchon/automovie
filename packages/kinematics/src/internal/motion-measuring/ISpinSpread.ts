/** How far a turn can be over a span from what it is in the middle, in the axes before the turn. */
export interface ISpinSpread {
  /** Angle between both rotations, radians. */
  readonly angle: number;

  /** Of its turning speed, radians per second. */
  readonly turning: number;

  /** Of the rate of its turning speed, radians per second squared. */
  readonly turningRate: number;
}
