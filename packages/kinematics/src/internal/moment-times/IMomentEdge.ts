/** One moment comes no earlier than `least - giving * share` seconds after another. */
export interface IMomentEdge {
  /** Number of the set that it leaves. */
  readonly from: number;

  /** Number of the set that it presses later. */
  readonly to: number;

  /** Seconds between the first moments of the two sets. */
  readonly least: number;

  /** What it gives way for each unit of giving: 0 for a bound that never does. */
  readonly share: number;

  /**
   * Number of the duration that asks for it, and -1 for the floor. Number `n` below that
   * is a need of moments at a share. Where a finding reads it, it follows from duration
   * `-2 - n`.
   */
  readonly duration: number;

  /** An upper bound reverses the endpoints, even when they name the same moment. */
  readonly upper?: boolean;

  /** Number of the moment from which it counts. */
  readonly tail: number;

  /** Number of the moment that it presses later. */
  readonly head: number;
}
