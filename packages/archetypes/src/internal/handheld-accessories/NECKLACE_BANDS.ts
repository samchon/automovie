import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeNecklace } from "../../props/AutoMovieArchetypeNecklace";
import { NECKLACE_BREADTH_SOURCE } from "../wearable-geometry/NECKLACE_BREADTH_SOURCE";
import { NECKLACE_CHAIN_MASS_SOURCE } from "../wearable-geometry/NECKLACE_CHAIN_MASS_SOURCE";
import { NECKLACE_CHAIN_SOURCE } from "../wearable-geometry/NECKLACE_CHAIN_SOURCE";
import { NECKLACE_DISC_SOURCE } from "../wearable-geometry/NECKLACE_DISC_SOURCE";
import { NECKLACE_RIBBON_SOURCE } from "../wearable-geometry/NECKLACE_RIBBON_SOURCE";

/** Per-kind bands for the nominal perimeter, breadth, disc diameter and mass. */
export const NECKLACE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeNecklace.Kind,
    Readonly<Record<AutoMovieArchetypeNecklace.Dimension, IAutoMovieArchetypeBand>>
  >
> = {
  chain: {
    length: AutoMovieArchetypeBand.metres(
      26 * AutoMovieArchetypeUnits.INCH,
      30 * AutoMovieArchetypeUnits.INCH,
      NECKLACE_CHAIN_SOURCE,
    ),
    breadth: AutoMovieArchetypeBand.metres(
      0.2,
      0.22,
      NECKLACE_BREADTH_SOURCE,
    ),
    disc: AutoMovieArchetypeBand.metres(
      0.012,
      0.012,
      NECKLACE_CHAIN_MASS_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.01,
      0.04,
      NECKLACE_CHAIN_MASS_SOURCE,
    ),
  },
  ribbon: {
    length: AutoMovieArchetypeBand.metres(
      0.8,
      1.0,
      NECKLACE_RIBBON_SOURCE,
    ),
    breadth: AutoMovieArchetypeBand.metres(
      0.2,
      0.22,
      NECKLACE_BREADTH_SOURCE,
    ),
    disc: AutoMovieArchetypeBand.metres(
      0.07,
      0.085,
      NECKLACE_DISC_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.45,
      0.556,
      NECKLACE_DISC_SOURCE,
    ),
  },
};
