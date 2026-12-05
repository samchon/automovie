import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

import type { IConsoleDataConsole } from "./IConsoleDataConsole";

/**
 * A Winsted E-SOC base console's fixed sizes, metres, from the maker's sheet:
 * its overall `depth`, 34-5/8 in, and its work surface's `surface` depth, 20
 * in, and `thickness`, 1-1/8 in.
 */
export const CONSOLE_DATA_CONSOLE: Readonly<IConsoleDataConsole> = {
  depth: 34.625 * AutoMovieArchetypeUnits.INCH,
  surface: 20 * AutoMovieArchetypeUnits.INCH,
  thickness: 1.125 * AutoMovieArchetypeUnits.INCH,
};
