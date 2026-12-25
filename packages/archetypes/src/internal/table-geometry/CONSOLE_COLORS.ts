import type { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";

/** Authored colors of a console, which its author may replace. */
export const CONSOLE_COLORS: Readonly<
  Record<AutoMovieArchetypeConsole.Colored, string>
> = {
  surface: "#c9c4b8",
  panels: "#5a5f66",
  bay: "#5a5f66",
};
