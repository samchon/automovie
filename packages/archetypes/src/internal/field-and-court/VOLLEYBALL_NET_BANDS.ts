import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import { noted } from "../authored-measures/noted";

/**
 * The volleyball net read.
 */
const GOAL_FIVB_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FIVB Official Volleyball Rules 2025-2028, Rule 2",
  address: "https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf",
  reads: "net top 2.43 m for men and 2.24 m for women (2.1.1); 1 m wide, 9.50 to 10 m long with 25 to 50 cm each side of the side bands, top band 7 cm (2.2); antennae 1.80 m long, 10 mm across, the top 80 cm above the net (2.4); posts 2.55 m high, 0.50 to 1.00 m outside the side lines (2.5.1)",
};

/** The sizes the rules give a volleyball net. */
export const VOLLEYBALL_NET_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeVolleyballNet.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
> = {
  width: AutoMovieArchetypeBand.metres(
    9.5,
    10,
    noted(
      GOAL_FIVB_SOURCE,
      "the net's length; the side bands 9 m apart, as 9.50 m less two 25 cm or 10 m less two 50 cm",
    ),
  ),
  board: AutoMovieArchetypeBand.value(
    "m",
    1,
    noted(GOAL_FIVB_SOURCE, "the net's width"),
  ),
  offset: AutoMovieArchetypeBand.metres(
    0.5,
    1,
    noted(GOAL_FIVB_SOURCE, "posts outside the side lines"),
  ),
  post: AutoMovieArchetypeBand.value("m", 2.55, GOAL_FIVB_SOURCE),
};
