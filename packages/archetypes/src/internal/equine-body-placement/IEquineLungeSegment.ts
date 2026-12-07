import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";

/** One rein's ride and the film second it takes over. */
export interface IEquineLungeSegment<Id extends string, D extends string> {
  /** The film second the rein begins. */
  from: number;

  /** The rein's ride, its halt and turns included. */
  ride: AutoMovieArchetypeRide.IRide<Id, D>;
}
