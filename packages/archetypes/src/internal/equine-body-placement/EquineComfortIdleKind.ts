import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";

/** An idle comfort act's kind: every comfort act but elimination. */
export type EquineComfortIdleKind = Exclude<
  AutoMovieArchetypeEquineComfortCue.Act["kind"],
  AutoMovieArchetypeEquineComfortCue.Elimination
>;
