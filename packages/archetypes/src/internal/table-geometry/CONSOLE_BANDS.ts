import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeConsole } from "../../furniture/AutoMovieArchetypeConsole";
import { CONSOLE_DATA_WINSTED } from "./CONSOLE_DATA_WINSTED";

/** Admitted height and mass intervals. Width comes from the selected size. */
export const CONSOLE_BANDS: Readonly<
  Record<Exclude<AutoMovieArchetypeConsole.Dimension, "width">, IAutoMovieArchetypeBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    (28 + 9 / 16) * AutoMovieArchetypeUnits.INCH,
    29 * AutoMovieArchetypeUnits.INCH,
    CONSOLE_DATA_WINSTED,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    60,
    110,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
