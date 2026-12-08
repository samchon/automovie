/**
 * The state of OMPL's seed generator (`createHumanRandomSeeds`): the
 * `std::ranlux24_base` engine's 24 words, its carry and index. Its caller owns
 * it, and `nextHumanRandomSeed` advances it in place.
 */
export interface IHumanRandomSeedsState {
  /**
   * The engine's words (`__x_`), 24 bits each.
   */
  words: number[];

  /**
   * The carry (`__c_`).
   */
  carry: number;

  /**
   * The next word's index (`__i_`).
   */
  index: number;
}
