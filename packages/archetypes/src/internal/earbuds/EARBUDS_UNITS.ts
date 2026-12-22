import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";

/** Units of every earbud and charging case measurement. */
export const EARBUDS_UNITS: Readonly<
  Record<AutoMovieArchetypeEarbuds.Dimension, AutoMovieModelUnit>
> = {
  headDiameter: "m",
  tipDiameter: "m",
  stemDiameter: "m",
  stemLength: "m",
  caseWidth: "m",
  caseHeight: "m",
  caseDepth: "m",
  lidHeight: "m",
  lidAngle: "degrees",
  slotDiameter: "m",
  mass: "kg",
};
