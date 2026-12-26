/** A knot at which a track does not go on as it came. */
export interface ITrackJump {
  readonly second: number;

  /** Whether the value itself jumps. Otherwise only its rate does. */
  readonly breaks: boolean;
}
