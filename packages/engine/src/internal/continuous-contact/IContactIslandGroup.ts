import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

/**
 * One atomic impact step emitted inside an island: the striker's contact event
 * and, when the contact is mutual, the carried weapon's simultaneous stop.
 */
export interface IContactIslandGroup {
  readonly time: number;
  readonly strikerId: string;
  readonly events: readonly IAutoMovieResolveContactEvents.IEvent[];
}
