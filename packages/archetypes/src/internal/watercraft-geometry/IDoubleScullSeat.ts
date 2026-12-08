/**
 * A racing shell's sliding seat (`DOUBLE_SCULL_SEAT`), metres.
 */
export interface IDoubleScullSeat {
  /** The seat top's height. */
  y: number;

  /** Its depth fore and aft. */
  depth: number;

  /** Its width across. */
  width: number;

  /** Its slide's travel along the rails. */
  travel: number;
}
