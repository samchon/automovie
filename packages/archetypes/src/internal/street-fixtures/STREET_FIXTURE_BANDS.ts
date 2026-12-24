import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { FIRE_HYDRANT_BORES } from "./FIRE_HYDRANT_BORES";
import { STREET_FIXTURE_BOLLARD } from "./STREET_FIXTURE_BOLLARD";
import { STREET_FIXTURE_DARLING } from "./STREET_FIXTURE_DARLING";
import { STREET_FIXTURE_POST } from "./STREET_FIXTURE_POST";
import { STREET_FIXTURE_SIGN } from "./STREET_FIXTURE_SIGN";
import { STREET_FIXTURE_STERNBERG } from "./STREET_FIXTURE_STERNBERG";
import { STREET_FIXTURE_WAVE } from "./STREET_FIXTURE_WAVE";

/** The hydrant whose nozzle and nut sizes were read, another than the one whose reaches were. */
const MUELLER: string =
  "Mueller Centurion A-403 submittal drawing FH-10018 revision C (https://www.muellercompany.com/sites/muellercompany.com/files/uploads/media/fh-10018_rev-c.pdf)";

/**
 * The published figure of each dimension of a street fixture whose author
 * states none, by kind, but those its models fix.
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
  trafficCone: {},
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
    pumperBore: AutoMovieArchetypeBand.metres(
      FIRE_HYDRANT_BORES.pumper,
      FIRE_HYDRANT_BORES.pumper,
      MUELLER,
    ),
    hoseBore: AutoMovieArchetypeBand.metres(
      FIRE_HYDRANT_BORES.hose,
      FIRE_HYDRANT_BORES.hose,
      MUELLER,
    ),
    nut: AutoMovieArchetypeBand.metres(
      FIRE_HYDRANT_BORES.nut,
      FIRE_HYDRANT_BORES.nut,
      MUELLER,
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
    top: AutoMovieArchetypeBand.metres(
      2.95 * AutoMovieArchetypeUnits.INCH,
      2.95 * AutoMovieArchetypeUnits.INCH,
      `${STREET_FIXTURE_WAVE}: the top`,
    ),
    baseHeight: AutoMovieArchetypeBand.metres(
      (11 + 7 / 8) * AutoMovieArchetypeUnits.INCH,
      (11 + 7 / 8) * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_WAVE,
    ),
    base: AutoMovieArchetypeBand.metres(
      (9 + 1 / 4) * AutoMovieArchetypeUnits.INCH,
      (9 + 1 / 4) * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_WAVE,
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
  },
};
