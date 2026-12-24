/** The way that something covers, in steps that follow each other in time. */
export type ICoveredWay = readonly ICoveredWay.IStep[];
export namespace ICoveredWay {
  /** A time in which the speed changes evenly. */
  export interface IStep {
    /** Its first second. */
    readonly start: number;

    /** Its last second. */
    readonly end: number;

    /** Metres that were covered before it. */
    readonly metres: number;

    /** Metres per second at its begin and at its end. */
    readonly speeds: readonly [number, number];
  }
}
