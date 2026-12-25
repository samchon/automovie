import type { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";

/** Authored colors of a valve, which its author may replace. */
export const VALVE_COLORS: Readonly<
  Record<AutoMovieArchetypeValve.Colored, string>
> = {
  body: "#4d5357",
  wheel: "#c8102e",
  stem: "#b9bec4",
};
