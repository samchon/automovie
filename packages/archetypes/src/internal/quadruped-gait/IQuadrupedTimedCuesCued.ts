import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

import type { IQuadrupedTimedCuesCue } from "./IQuadrupedTimedCuesCue";

/** A timed path with its cues. */
export interface IQuadrupedTimedCuesCued {
  /** Discriminant of a cued route among a ride's routes. */
  kind: "cued";

  /** The planned trajectory, such as `AutoMovieArchetypeTrajectory.timed`'s. */
  plan: AutoMovieArchetypeTrajectory.IPlan;
  /** The requests, in order and not overlapping. */
  cues: readonly IQuadrupedTimedCuesCue[];
}
