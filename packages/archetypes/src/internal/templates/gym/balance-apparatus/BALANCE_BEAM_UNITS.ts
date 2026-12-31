import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBalanceBeam } from "../../../../templates/gym/AutoMovieArchetypeBalanceBeam";

/** Metres for the balance beam's geometry and kilograms for the model's mass. */
export const BALANCE_BEAM_UNITS: Readonly<
  Record<AutoMovieArchetypeBalanceBeam.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  height: "m",
  width: "m",
  sectionWidth: "m",
  sectionDepth: "m",
  mass: "kg",
  padding: "m",
  stands: "m",
  baseWidth: "m",
  baseHeight: "m",
  baseDepth: "m",
  postWidth: "m",
  postDepth: "m",
  brace: "m",
};
