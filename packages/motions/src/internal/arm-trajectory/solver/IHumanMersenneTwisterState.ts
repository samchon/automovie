/**
 * The state of one generator: the 624 words and the next one's index.
 */
export interface IHumanMersenneTwisterState {
  /**
   * The state vector (`mt`), 32-bit words.
   */
  words: Uint32Array;

  /**
   * The next word's index (`mti`); 624 asks for the next 624 words.
   */
  index: number;
}
