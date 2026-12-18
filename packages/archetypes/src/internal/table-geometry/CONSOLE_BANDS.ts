import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";

/** Admitted height and mass intervals. Width comes from the selected size. */
export const CONSOLE_BANDS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeConsole.Dimension, "width">,
    IAutoMovieModelBand
  >
> = {
  height: AutoMovieArchetypeBand.metres(
    (28 + 9 / 16) * AutoMovieArchetypeUnits.INCH,
    29 * AutoMovieArchetypeUnits.INCH,
    'Winsted E-SOC Control Station specification sheet: "Base Consoles shall be 34-5/8" (880mm) deep, 29" (736mm) high" in 48, 60 and 72 in widths (5.1); "a 20" (508mm) deep 1-1/8" (32mm) thick" work surface (1.6); the side profile\'s work surface at 28-7/8 in (733 mm) and the ergonomic page\'s 28-9/16 in (726 mm) (https://www.winsted.com/media/25vlxeet/e-soc-specsheet.pdf)',
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    60,
    110,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
