import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";

/** Authored colors of a siege engine, which its author may replace. */
export const SIEGE_ENGINE_COLORS: Readonly<
  Record<AutoMovieArchetypeSiegeEngine.Colored, string>
> = {
  wood: "#6b5a3e",
  iron: "#5a5a5a",
  cord: "#645139",
};
