/**
 * The nostril flare's authored shape.
 */
export interface IEquineBreathingFlare {
  /**
   * Breaths per minute at which a breath flares the nostrils fully.
   */
  rate: number;

  /**
   * The widening of a full flare, a fraction of the nostril's radius.
   */
  widen: number;
}
