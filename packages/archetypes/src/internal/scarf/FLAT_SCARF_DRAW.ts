import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { SCARF_CLOTH } from "./SCARF_CLOTH";
import { SCARF_UNITS } from "./SCARF_UNITS";

type Dimension = AutoMovieArchetypeScarf.Dimension;

/** Cloth dimensions shared by the loose panel and all gathered forms. */
export const FLAT_SCARF_DRAW: IAutoMovieModelDraw<Dimension> = {
  family: "scarf",
  units: SCARF_UNITS,
  limits: authoredLimits(SCARF_UNITS, SCARF_CLOTH),
};
