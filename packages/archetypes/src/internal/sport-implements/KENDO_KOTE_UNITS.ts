import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKendoKote } from "../../models/sport/equipment/AutoMovieArchetypeKendoKote";

/** The unit of each of its dimensions. */
export const KENDO_KOTE_UNITS: Readonly<Record<AutoMovieArchetypeKendoKote.Dimension, AutoMovieModelUnit>> = {
  width: "m",
  height: "m",
  depth: "m",
  padThickness: "m",
  cuffLength: "m",
  cuffDiameter: "m",
  wristBend: "degrees",
  wearReach: "m",
  strikeReach: "m",
  thumbDiameter: "m",
  thumbLength: "m",
  thumbGap: "degrees",
  thumbSpread: "degrees",
  mass: "kg",
};
