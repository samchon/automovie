/** A second at which the balanced lean of a way, or how fast it leans, changes at once. */
export interface ILeanJump {
  /** Seconds since the begin. */
  readonly second: number;

  /** The lean behind it less the one before it, degrees. */
  readonly value: number;

  /** Its rate behind it less the one before it, degrees per second. */
  readonly rate: number;
}
