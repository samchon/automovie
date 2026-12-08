/**
 * A declared contact of a pair.
 */
export interface IWithinContact {
  /**
   * Its place among the declared contacts.
   */
  place: number;

  /**
   * The depth it allows; absent when the pair is not read.
   */
  depth: number | undefined;
}
