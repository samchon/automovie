/**
 * Two bodies measured together.
 */
export interface IPassageSearchPair {
  /**
   * The earlier-listed participant's name.
   */
  subject: string;

  /**
   * The later-listed participant's or the obstacle's name.
   */
  other: string;

  /**
   * The margin the pair keeps, metres.
   */
  required: number;

  /**
   * The pair's clearance at any film second.
   *
   * @param seconds The film second.
   * @returns Metres.
   */
  at(seconds: number): number;

  /**
   * The pair's clearance at a measured instant, from the shared placements.
   *
   * @param k The instant's index.
   * @returns Metres.
   */
  sampled(k: number): number;
}
