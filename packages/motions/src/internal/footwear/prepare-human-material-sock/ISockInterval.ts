
import type { ISockSample } from "./ISockSample";

/** One cloth interval and the displayed seconds it reads. */
export interface ISockInterval {
  /** The earlier cloth sample. */
  before: ISockSample;

  /** The later cloth sample. */
  after: ISockSample;

  /** The displayed seconds the interval reads, in reading order. */
  read: number[];

  /** The displayed seconds the interval places, in placing order. */
  fresh: number[];
}
