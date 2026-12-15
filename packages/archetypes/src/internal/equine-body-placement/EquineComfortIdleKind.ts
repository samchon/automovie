import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/equine/AutoMovieArchetypeEquineComfortCue";

/** An idle comfort act's kind: every comfort act but elimination. */
export type EquineComfortIdleKind = Exclude<
  AutoMovieArchetypeEquineComfortCue.Act["kind"],
  AutoMovieArchetypeEquineComfortCue.Elimination
>;
