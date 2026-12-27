import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { noted } from "../authored-measures/noted";

/**
 * The facilities rules, read.
 */
const POOL_EDGE_FR_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FINA Facilities Rules 2017-2021",
  address: "https://artisticswimming.ca/wp-content/uploads/2021/10/fina_facilities_2017-2021.pdf",
};

type Bands = Readonly<
  Partial<Record<AutoMovieArchetypePoolEdge.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
>;

/** The bands of the end wall and its rest ledge, and of a starting platform on it. */
export const POOL_EDGE_BANDS: Readonly<Record<"wall" | "platform", Bands>> = {
  wall: {
    width: AutoMovieArchetypeBand.value(
      "m",
      2.5,
      noted(
        POOL_EDGE_FR_SOURCE,
        "FR 2.5: lanes at least 2.5 m wide; the model takes the least",
      ),
    ),
    freeboard: AutoMovieArchetypeBand.value(
      "m",
      0.3,
      noted(
        POOL_EDGE_FR_SOURCE,
        "FR 2.4.3 and FR 2.15: the end wall to 0.3 m above the water for the touch panels",
      ),
    ),
    poolDepth: AutoMovieArchetypeBand.value(
      "m",
      1.35,
      noted(
        POOL_EDGE_FR_SOURCE,
        "FR 2.3: at least 1.35 m where starting platforms stand; the model takes the least",
      ),
    ),
    ledgeDepth: AutoMovieArchetypeBand.value(
      "m",
      1.2,
      noted(
        POOL_EDGE_FR_SOURCE,
        "FR 2.4.2: rest ledges not less than 1.2 m below the water; the model takes the least",
      ),
    ),
    ledgeWidth: AutoMovieArchetypeBand.metres(
      0.1,
      0.15,
      noted(POOL_EDGE_FR_SOURCE, "FR 2.4.2: rest ledges 0.1 to 0.15 m wide"),
    ),
  },
  platform: {
    platformHeight: AutoMovieArchetypeBand.metres(
      0.5,
      0.75,
      noted(
        POOL_EDGE_FR_SOURCE,
        "FR 2.7: the platform 0.5 to 0.75 m above the water",
      ),
    ),
    platformSize: AutoMovieArchetypeBand.value(
      "m",
      0.5,
      noted(
        POOL_EDGE_FR_SOURCE,
        "FR 2.7: the top at least 0.5 x 0.5 m; the model takes the least",
      ),
    ),
    slope: AutoMovieArchetypeBand.of(
      "degrees",
      0,
      10,
      noted(POOL_EDGE_FR_SOURCE, "FR 2.7: the slope not more than 10 degrees"),
    ),
  },
};
