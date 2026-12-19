import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { LOAD_CONTENTS } from "./LOAD_CONTENTS";

const EURO: string =
  "Euro container after VDA 4500, 600 x 400 mm base, 147.5 or 280 mm high, grip holes about 12 x 4 cm in the middle of the top lips (Wikipedia, Euro container, https://en.wikipedia.org/wiki/Euro_container)";
const SACK: string =
  "25 kg cement bag, 410 x 413 x 150 mm (Cork Builders Providers listing) and Heidelberg Materials' 25 kg bags, both seen only in search results";

/**
 * Shape, empty mass and contents of each load kind. A sack's mass is already
 * its full one.
 */
export const LOAD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeLoad.Kind,
    Readonly<Record<AutoMovieArchetypeLoad.Dimension, IAutoMovieModelBand>>
  >
> = {
  crate: {
    length: AutoMovieArchetypeBand.metres(0.6, 0.6, EURO, true),
    depth: AutoMovieArchetypeBand.metres(0.4, 0.4, EURO, true),
    height: AutoMovieArchetypeBand.metres(0.1475, 0.28, EURO, true),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.5,
      2.5,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
    load: AutoMovieArchetypeBand.of(
      "kg",
      0,
      LOAD_CONTENTS,
      "what the heaviest crate leaves of the 25 kg total (https://www.hse.gov.uk/pubns/indg143.pdf)",
    ),
  },
  sack: {
    length: AutoMovieArchetypeBand.metres(0.41, 0.413, SACK, true),
    depth: AutoMovieArchetypeBand.metres(0.41, 0.413, SACK, true),
    height: AutoMovieArchetypeBand.metres(0.15, 0.15, SACK, true),
    mass: AutoMovieArchetypeBand.of("kg", 25, 25, SACK, true),
    load: AutoMovieArchetypeBand.of(
      "kg",
      0,
      0,
      "a sack already represents its full mass",
    ),
  },
};
