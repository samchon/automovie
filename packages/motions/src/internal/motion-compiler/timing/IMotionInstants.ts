/** The earliest second of each instant that a set of spans allows. */
export interface IMotionInstants {
  /** Each instant's earliest second after the opening. */
  times: ReadonlyMap<string, number>;

  /** An instant that must follow itself, so no schedule exists; absent when one does. */
  cycle?: string;
}
