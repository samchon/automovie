/*
 * A posture's static balance as `HumanBalance` reads it: the whole-body centre
 * of mass placed on one solve of the posture, the feet's bearing base, and the
 * centre's offset and margin against that base along the heading.
 */

/**
 * A posture's balance: `HumanBalance.offset` and `HumanBalance.margin`,
 * metres, and whether both heels bear.
 */
export interface IHumanBalanceReadingReading {
  /**
   * How far the centre of mass lies ahead of the base's middle along the
   * heading, metres.
   */
  offset: number;

  /**
   * The static margin of stability, metres, positive inside the base.
   */
  margin: number;

  /**
   * Whether both heels bear.
   */
  flat: boolean;

  /**
   * Rigid backward translation to the closest reachable boundary, when
   * requested.
   */
  candidate?: number;
}
