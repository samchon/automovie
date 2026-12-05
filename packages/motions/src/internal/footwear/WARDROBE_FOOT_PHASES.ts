/**
 * Shares of the hold, between the foot's rise and its set down, at which
 * the hand takes the footwear's place, the footwear passes, and the
 * exchange is done.
 */
export const WARDROBE_FOOT_PHASES: Readonly<IWardrobeFootPhaseShares> = {
  grip: 0.24,
  pass: 0.49,
  finish: 0.7,
};

/**
 * The shares of the hold `WARDROBE_FOOT_PHASES` gives.
 */
interface IWardrobeFootPhaseShares {
  /**
   * Where the hand has the footwear's place.
   */
  grip: number;

  /**
   * Where the footwear has passed under or out from the foot.
   */
  pass: number;

  /**
   * Where the exchange is done.
   */
  finish: number;
}
