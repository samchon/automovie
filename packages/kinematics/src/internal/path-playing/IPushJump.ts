/** A second at which the push that carries a frame changes at once. */
export interface IPushJump {
  /** Seconds since the begin. */
  readonly second: number;

  /** Greatest angle in degrees between the push and the frame that turns ahead of it and after it. */
  readonly off: number;
}
