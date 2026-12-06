import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBarrel } from "../../furniture/AutoMovieArchetypeBarrel";
import { BARREL_DRUM } from "../storage-mechanisms/BARREL_DRUM";
import { BARREL_KEG } from "../storage-mechanisms/BARREL_KEG";
import { BARREL_KEG_MASS } from "../storage-mechanisms/BARREL_KEG_MASS";

/**
 * The steel drum's fixed diameter and the keg's diameter, height and mass
 * ranges.
 */
export const BARREL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBarrel.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBarrel.Dimension, IAutoMovieArchetypeBand>>
    >
  >
> = {
  steelDrum: {
    diameter: AutoMovieArchetypeBand.metres(
      22.5 * AutoMovieArchetypeUnits.INCH,
      22.5 * AutoMovieArchetypeUnits.INCH,
      BARREL_DRUM,
    ),
  },
  keg: {
    diameter: AutoMovieArchetypeBand.metres(0.379, 0.383, BARREL_KEG),
    height: AutoMovieArchetypeBand.metres(0.597, 0.603, BARREL_KEG),
    mass: AutoMovieArchetypeBand.of("kg", 11.2, 12.1, BARREL_KEG_MASS, true),
  },
};
