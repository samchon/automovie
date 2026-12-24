/** A jump or an end, as a bar states it. */
export interface IScoreJump {
  /** Name of the sign it leads to; "" where it needs none. */
  readonly target: string;

  /** Playings of the bar on which it is taken; null when none are written. */
  readonly times: readonly number[] | null;
}
