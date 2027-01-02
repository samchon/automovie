import type { AutoMovieArchetypeTissueBox } from "../../../templates/props/household/AutoMovieArchetypeTissueBox";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const TISSUE_BOX_UNITS: Readonly<Record<AutoMovieArchetypeTissueBox.Dimension, AutoMovieModelUnit>> = {
  length: "m",
  width: "m",
  side: "m",
  height: "m",
  wallThickness: "m",
  slotLength: "m",
  slotWidth: "m",
  tipHeight: "m",
  tipThickness: "m",
  stackHeight: "m",
  stackGap: "m",
  gatherWidth: "m",
  fanWidth: "m",
  fanHeight: "m",
  tipWidth: "m",
  fanSway: "m",
  tipSway: "m",
  mass: "kg",
};
