
import type { ISockSight } from "./ISockSight";

/** The displayed foot at one action second. */
export interface ISockObservation extends ISockSight {
  /** The action second. */
  time: number;

  /** The first cue the second breaks, or undefined. */
  broken: string | undefined;
}
