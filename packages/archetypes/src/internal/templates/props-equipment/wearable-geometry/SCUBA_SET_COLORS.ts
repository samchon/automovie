import type { AutoMovieArchetypeScubaSet } from "../../../../templates/props/AutoMovieArchetypeScubaSet";

/** Authored colors of a scuba set, which its author may replace. */
export const SCUBA_SET_COLORS: Readonly<
  Record<AutoMovieArchetypeScubaSet.Colored, string>
> = {
  cylinder: "#c8cdd1",
  jacket: "#1f2a36",
  valve: "#6b7177",
  regulator: "#1f2a36",
};
