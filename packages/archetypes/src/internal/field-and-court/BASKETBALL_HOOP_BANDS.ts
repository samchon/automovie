import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { noted } from "../authored-measures/noted";

/**
 * The basketball equipment read.
 */
const GOAL_FIBA_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FIBA Official Basketball Rules 2026, Basketball Equipment",
  address: "https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf",
  reads: "backboard 1,800 x 1,050 mm (1.1.3), 11.8 to 13.5 mm thick (1.1.1), its bottom edge 150 mm below the ring's top (1.1.5); ring's top 3,050 mm above the floor (1.2.4), inside diameter 450 to 459 mm, metal 16 to 20 mm (1.2.1), its nearest inside point 151 mm from the backboard's face (1.2.5)",
};

/** The sizes the rules give a basketball hoop. */
export const BASKETBALL_HOOP_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeBasketballHoop.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
> = {
  width: AutoMovieArchetypeBand.value(
    "m",
    1.8,
    noted(GOAL_FIBA_SOURCE, "the backboard"),
  ),
  board: AutoMovieArchetypeBand.value(
    "m",
    1.05,
    noted(GOAL_FIBA_SOURCE, "the backboard"),
  ),
  thickness: AutoMovieArchetypeBand.metres(0.0118, 0.0135, GOAL_FIBA_SOURCE),
  height: AutoMovieArchetypeBand.value(
    "m",
    3.05,
    noted(GOAL_FIBA_SOURCE, "the ring's top"),
  ),
  ring: AutoMovieArchetypeBand.metres(
    0.45,
    0.459,
    noted(GOAL_FIBA_SOURCE, "inside diameter"),
  ),
  bar: AutoMovieArchetypeBand.metres(
    0.016,
    0.02,
    noted(GOAL_FIBA_SOURCE, "the ring's metal"),
  ),
  offset: AutoMovieArchetypeBand.value("m", 0.151, GOAL_FIBA_SOURCE),
};
