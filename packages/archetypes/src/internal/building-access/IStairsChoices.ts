import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";

/** The discrete choices a flight is made by. */
export interface IStairsChoices {
  /** The class that sets the width. */
  occupancy: AutoMovieArchetypeStairs.Occupancy;

  /** The sides with a handrail. */
  rail: AutoMovieArchetypeStairs.Rail;
}
