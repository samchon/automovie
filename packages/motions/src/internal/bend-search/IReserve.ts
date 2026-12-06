/**
 * The reserved interval of a range: its ends drawn in by the strain's `RESERVE`
 * share of its width.
 */
export interface IReserve {
  /**
   * The reserved start, degrees.
   */
  lo: number;

  /**
   * The reserved end, degrees.
   */
  hi: number;
}
