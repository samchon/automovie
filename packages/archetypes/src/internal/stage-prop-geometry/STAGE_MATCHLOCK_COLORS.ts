import type { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";

/** Authored colors of a matchlock, which its author may replace. */
export const STAGE_MATCHLOCK_COLORS: Readonly<
  Record<AutoMovieArchetypeStageMatchlock.Colored, string>
> = {
  stock: "#6b4a2f",
  steel: "#55595f",
  lock: "#55595f",
  cord: "#3b2a1e",
};
