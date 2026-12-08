/**
 * A reading over its bound.
 */
export interface IOver {
  /**
   * The slot of its bound and place.
   */
  slot: number;

  /**
   * The bound.
   */
  check: string;

  /**
   * The place.
   */
  where: string;

  /**
   * The reading.
   */
  value: number;

  /**
   * The bound's limit.
   */
  limit: number;

  /**
   * Its film second.
   */
  time: number;
}
