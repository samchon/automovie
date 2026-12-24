/** A second at which the balanced lean of a way changes at once. */
export interface ILeanJump {
  /** Seconds since the begin. */
  readonly second: number;

  /** The lean behind it less the one before it, degrees. */
  readonly value: number;
}
