import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";

/**
 * Converts the 48, 60 and 72 inch options to widths in metres.
 */
export const CONSOLE_SIZES = {
  "48in": { width: 48 * AutoMovieArchetypeUnits.INCH },
  "60in": { width: 60 * AutoMovieArchetypeUnits.INCH },
  "72in": { width: 72 * AutoMovieArchetypeUnits.INCH },
} satisfies Readonly<
  Record<
    string,
    Readonly<Partial<Record<AutoMovieArchetypeConsole.Dimension, number>>>
  >
>;
