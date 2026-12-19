import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { STREET_FIXTURE_BOLLARD } from "./STREET_FIXTURE_BOLLARD";
import { STREET_FIXTURE_BRIMAR } from "./STREET_FIXTURE_BRIMAR";
import { STREET_FIXTURE_DARLING } from "./STREET_FIXTURE_DARLING";
import { STREET_FIXTURE_MUELLER } from "./STREET_FIXTURE_MUELLER";
import { STREET_FIXTURE_MUTCD } from "./STREET_FIXTURE_MUTCD";
import { STREET_FIXTURE_POST } from "./STREET_FIXTURE_POST";
import { STREET_FIXTURE_SIGN } from "./STREET_FIXTURE_SIGN";
import { STREET_FIXTURE_STERNBERG } from "./STREET_FIXTURE_STERNBERG";
import { STREET_FIXTURE_WAVE } from "./STREET_FIXTURE_WAVE";

/**
 * The band of each free dimension of AutoMovieArchetypeStreetFixture, by kind, but
 * those its models fix.
 */
export const STREET_FIXTURE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeStreetFixture.Kind,
    Readonly<
      Partial<
        Record<
          AutoMovieArchetypeStreetFixture.Dimension,
          IAutoMovieModelBand
        >
      >
    >
  >
> = {
  trafficCone: {
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.5,
      7 * AutoMovieArchetypeUnits.POUND,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}; the Brimar 28 in cone weighs 7 lb; heights by ${STREET_FIXTURE_MUTCD}, each cone in the proportions of ${STREET_FIXTURE_BRIMAR}`,
      true,
    ),
  },
  bollard: {
    height: AutoMovieArchetypeBand.metres(
      36 * AutoMovieArchetypeUnits.INCH,
      36 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_BOLLARD,
    ),
  },
  hydrant: {
    height: AutoMovieArchetypeBand.metres(
      30.5 * AutoMovieArchetypeUnits.INCH,
      30.5 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_DARLING,
    ),
    nozzleHeight: AutoMovieArchetypeBand.metres(
      18 * AutoMovieArchetypeUnits.INCH,
      18 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_DARLING,
    ),
    pumperReach: AutoMovieArchetypeBand.metres(
      8.84 * AutoMovieArchetypeUnits.INCH,
      8.84 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_DARLING,
    ),
    hoseReach: AutoMovieArchetypeBand.metres(
      8.48 * AutoMovieArchetypeUnits.INCH,
      8.48 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_DARLING,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      8.66 * AutoMovieArchetypeUnits.INCH,
      8.66 * AutoMovieArchetypeUnits.INCH,
      `${STREET_FIXTURE_MUELLER}: the 8.66 in is unlabelled and taken as the barrel's`,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      90,
      150,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  lampPost: {
    height: AutoMovieArchetypeBand.metres(
      12 * AutoMovieArchetypeUnits.FOOT,
      12 * AutoMovieArchetypeUnits.FOOT,
      STREET_FIXTURE_WAVE,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      3 * AutoMovieArchetypeUnits.INCH,
      3 * AutoMovieArchetypeUnits.INCH,
      `${STREET_FIXTURE_WAVE}: the butt`,
    ),
    base: AutoMovieArchetypeBand.metres(
      (9 + 1 / 4) * AutoMovieArchetypeUnits.INCH,
      (9 + 1 / 4) * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_WAVE,
    ),
    baseHeight: AutoMovieArchetypeBand.metres(
      (11 + 7 / 8) * AutoMovieArchetypeUnits.INCH,
      (11 + 7 / 8) * AutoMovieArchetypeUnits.INCH,
      `${STREET_FIXTURE_WAVE}: the 11 7/8 in is unlabelled and taken as the base's`,
      true,
    ),
    head: AutoMovieArchetypeBand.metres(
      21 * AutoMovieArchetypeUnits.INCH,
      21 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_STERNBERG,
    ),
    headHeight: AutoMovieArchetypeBand.metres(
      40 * AutoMovieArchetypeUnits.INCH,
      40 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_STERNBERG,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      20,
      40,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  signPost: {
    height: AutoMovieArchetypeBand.metres(
      7 * AutoMovieArchetypeUnits.FOOT,
      7 * AutoMovieArchetypeUnits.FOOT,
      STREET_FIXTURE_SIGN,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      2 * AutoMovieArchetypeUnits.INCH,
      2 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_POST,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      8,
      15,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
