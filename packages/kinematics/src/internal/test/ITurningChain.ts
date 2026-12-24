import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import type { ITrackSpan } from "../motion-measuring/ITrackSpan";

/** The last frame of a drawn chain of hinges, seen from the world. */
export interface ITurningChain {
  /** Place, attitude and their rates at a second, from the angles alone. */
  readonly read: (second: number) => ITrackEnd;

  /** The cubics over a span with bounds that follow from the angles alone. */
  readonly span: (start: number, end: number) => ITrackSpan;
}
