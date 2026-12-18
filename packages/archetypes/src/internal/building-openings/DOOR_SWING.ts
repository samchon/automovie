import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { DOOR_ADA } from "./DOOR_ADA";

/**
 * The bands of a hinged door's swing.
 */
export const DOOR_SWING: IAutoMovieModelBand = AutoMovieArchetypeBand.of(
  "degrees",
  90,
  90,
  `${DOOR_ADA} 404.2.3 measures the clear width with the door open 90 degrees; no greater opening was found at a source`,
  true,
);
