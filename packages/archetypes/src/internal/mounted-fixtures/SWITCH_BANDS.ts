import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { together } from "../authored-measures/together";
import { ADA_RANGES } from "../building-access/ADA_RANGES";

/** The cited band of each free dimension, by kind. */
export const SWITCH_BANDS: Readonly<
  Record<
    AutoMovieArchetypeSwitch.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeSwitch.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  rocker: {
    height: AutoMovieArchetypeBand.metres(
      ADA_RANGES.reach.low,
      ADA_RANGES.reach.high,
      ADA_RANGES.reach.source,
    ),
  },
  button: {
    height: AutoMovieArchetypeBand.metres(
      ADA_RANGES.reach.low,
      ADA_RANGES.reach.high,
      together(
        {
          type: "web",
          title: "2010 ADA Standards 407.2.1.1",
          address: "https://www.access-board.gov/ada/chapter/ch04/",
          reads: "call buttons within the reach ranges of 308",
        },
        ADA_RANGES.reach.source,
      ),
    ),
  },
};
