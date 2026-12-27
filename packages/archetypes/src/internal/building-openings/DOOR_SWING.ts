import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { noted } from "../authored-measures/noted";
import { DOOR_ADA } from "./DOOR_ADA";

/**
 * The bands of a hinged door's swing.
 */
export const DOOR_SWING: IAutoMovieModelValue = AutoMovieArchetypeBand.value(
  "degrees",
  90,
  noted(
    DOOR_ADA,
    "404.2.3 measures the clear width with the door open 90 degrees",
  ),
);
