import type {
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { noted } from "../authored-measures/noted";
import { FIRE_HYDRANT_BORES } from "./FIRE_HYDRANT_BORES";
import { STREET_FIXTURE_BOLLARD } from "./STREET_FIXTURE_BOLLARD";
import { STREET_FIXTURE_DARLING } from "./STREET_FIXTURE_DARLING";
import { STREET_FIXTURE_POST } from "./STREET_FIXTURE_POST";
import { STREET_FIXTURE_SIGN } from "./STREET_FIXTURE_SIGN";
import { STREET_FIXTURE_STERNBERG } from "./STREET_FIXTURE_STERNBERG";
import { STREET_FIXTURE_WAVE } from "./STREET_FIXTURE_WAVE";

/** The hydrant whose nozzle and nut sizes were read, another than the one whose reaches were. */
const MUELLER: IAutoMovieModelSource = {
  type: "web",
  title: "Mueller Centurion A-403 submittal drawing FH-10018 revision C",
  address: "https://www.muellercompany.com/sites/muellercompany.com/files/uploads/media/fh-10018_rev-c.pdf",
};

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
          IAutoMovieModelValue
        >
      >
    >
  >
> = {
  trafficCone: {},
  bollard: {
    height: AutoMovieArchetypeBand.value(
      "m",
      36 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_BOLLARD,
    ),
  },
  hydrant: {
    height: AutoMovieArchetypeBand.value(
      "m",
      30.5 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_DARLING,
    ),
    nozzleHeight: AutoMovieArchetypeBand.value(
      "m",
      18 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_DARLING,
    ),
    pumperReach: AutoMovieArchetypeBand.value(
      "m",
      8.84 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_DARLING,
    ),
    hoseReach: AutoMovieArchetypeBand.value(
      "m",
      8.48 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_DARLING,
    ),
    pumperBore: AutoMovieArchetypeBand.value(
      "m",
      FIRE_HYDRANT_BORES.pumper,
      MUELLER,
    ),
    hoseBore: AutoMovieArchetypeBand.value(
      "m",
      FIRE_HYDRANT_BORES.hose,
      MUELLER,
    ),
    nut: AutoMovieArchetypeBand.value(
      "m",
      FIRE_HYDRANT_BORES.nut,
      MUELLER,
    ),
  },
  lampPost: {
    height: AutoMovieArchetypeBand.value(
      "m",
      12 * AutoMovieArchetypeUnits.FOOT,
      STREET_FIXTURE_WAVE,
    ),
    diameter: AutoMovieArchetypeBand.value(
      "m",
      3 * AutoMovieArchetypeUnits.INCH,
      noted(STREET_FIXTURE_WAVE, "the butt"),
    ),
    top: AutoMovieArchetypeBand.value(
      "m",
      2.95 * AutoMovieArchetypeUnits.INCH,
      noted(STREET_FIXTURE_WAVE, "the top"),
    ),
    baseHeight: AutoMovieArchetypeBand.value(
      "m",
      (11 + 7 / 8) * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_WAVE,
    ),
    base: AutoMovieArchetypeBand.value(
      "m",
      (9 + 1 / 4) * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_WAVE,
    ),
    head: AutoMovieArchetypeBand.value(
      "m",
      21 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_STERNBERG,
    ),
    headHeight: AutoMovieArchetypeBand.value(
      "m",
      40 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_STERNBERG,
    ),
  },
  signPost: {
    height: AutoMovieArchetypeBand.value(
      "m",
      7 * AutoMovieArchetypeUnits.FOOT,
      STREET_FIXTURE_SIGN,
    ),
    diameter: AutoMovieArchetypeBand.value(
      "m",
      2 * AutoMovieArchetypeUnits.INCH,
      STREET_FIXTURE_POST,
    ),
  },
};
