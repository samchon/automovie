import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";

/*
 * A rider's or a cue's named-gait requests on a timed path: over each
 * film-second interval the ride takes the named gait and lead, as a trajectory leg
 * naming them does; elsewhere the declared change rule chooses by speed.
 */
/** One named-gait request. */
export interface IQuadrupedTimedCuesCue {
  /** The film second the request begins. */
  from: number;
  /** The film second it ends, after from. */
  to: number;
  /** The gait asked for. */
  gait: AutoMovieArchetypeQuadrupedGait.Gait;
  /** The lead of a leaded gait; the left when absent. */
  lead?: AutoMovieArchetypeQuadrupedGait.Lead;
}
