import type { ITrackEnd } from "../motion-measuring/ITrackEnd";

/** The last frame of a drawn chain of hinges, seen from the world. */
export interface ITurningChain {
  /** Place, attitude and their rates at a second, from the angles alone. */
  readonly read: (second: number) => ITrackEnd;
}
