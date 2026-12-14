/** One claim's opening or closing second in a slot's sweep. */
export interface ISlotSweepEvent {
  time: number;
  /** 0 closes, 1 opens: closings sort first at one second. */
  opens: 0 | 1;
  index: number;
}
