import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeClub } from "../../weapons/AutoMovieArchetypeClub";
import { CLUB_BATON_SOURCE } from "./CLUB_BATON_SOURCE";
import { CLUB_RULE_SOURCE } from "./CLUB_RULE_SOURCE";

/**
 * The retained free-dimension bands.
 */
export const CLUB_BUILD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeClub.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeClub.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  bat: {
    diameter: AutoMovieArchetypeBand.metres(
      2.5 * AutoMovieArchetypeUnits.INCH,
      2.61 * AutoMovieArchetypeUnits.INCH,
      `${CLUB_RULE_SOURCE}; the lower end, 2.5 in, is an estimate`,
      true,
    ),
    handleDiameter: AutoMovieArchetypeBand.metres(
      0.9 * AutoMovieArchetypeUnits.INCH,
      0.025,
      "about 0.9 in at the handle's thinnest, read off the profile plotted in Nathan, Smith and Russell 2026, Figure 2 (https://baseball.physics.illinois.edu/ISEA2026-Torpedo-v7.pdf), not a stated number",
      true,
    ),
  },
  baton: {
    diameter: AutoMovieArchetypeBand.metres(
      1.25 * AutoMovieArchetypeUnits.INCH,
      1.25 * AutoMovieArchetypeUnits.INCH,
      CLUB_BATON_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      13 * AutoMovieArchetypeUnits.OUNCE,
      21.6 * AutoMovieArchetypeUnits.OUNCE,
      "Monadnock 26 in wood baton, 13 oz, and MP26 polycarbonate baton, 21.6 oz, retailer listings",
      true,
    ),
  },
};
