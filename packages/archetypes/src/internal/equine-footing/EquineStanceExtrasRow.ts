import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/equine/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeEquineEncounterCue } from "../../animals/equine/AutoMovieArchetypeEquineEncounterCue";

/** The comfort and encounter rows that use the shared stance planner. */
export type EquineStanceExtrasRow =
  | AutoMovieArchetypeEquineComfortCue.Row
  | AutoMovieArchetypeEquineEncounterCue.Row;
