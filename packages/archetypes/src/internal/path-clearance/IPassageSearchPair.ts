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
   * Parameter seconds: The film second.
   * Returns: Metres.
   */
  at(seconds: number): number;

  /**
   * The pair's clearance at a measured instant, from the shared placements.
   * Parameter k: The instant's index.
   * Returns: Metres.
   */
  sampled(k: number): number;
}
