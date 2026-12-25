import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/**
 * The sizes a console has until its author states others. The end panels'
 * thickness and the bay's sheet are estimated.
 *
 * @reference Winsted, E-SOC control station specification sheet,
 *   https://www.winsted.com/media/25vlxeet/e-soc-specsheet.pdf: base consoles
 *   34-5/8 in deep and 29 in high, with a work surface 20 in deep and 1-1/8 in
 *   thick.
 */
export const CONSOLE_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypeConsole.Dimension, number>>
> = {
  height: 29 * INCH,
  depth: 34.625 * INCH,
  reach: 20 * INCH,
  slab: 1.125 * INCH,
  panel: 0.03,
  sheet: 0.0015,
};
