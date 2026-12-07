import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { DOOR_ADA } from "./DOOR_ADA";

/**
 * The bands of a hinged door's swing.
 */
export const DOOR_SWING: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.of(
  "degrees",
  90,
  90,
  `${DOOR_ADA} 404.2.3 measures the clear width with the door open 90 degrees; no greater opening was found at a source`,
  true,
);
