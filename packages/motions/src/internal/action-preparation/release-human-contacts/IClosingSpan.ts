/**
 * The span of the motion a track closes a limb over.
 */
export interface IClosingSpan {
  /** Its start, a ratio of the motion's end. */
  start: number;

  /** Its end, a ratio of the motion's end. */
  end: number;
}
