import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";

/** Units of the packing-tool measurements. */
export const PACKING_TOOLS_UNITS: Readonly<
  Record<AutoMovieArchetypePackingTools.Dimension, AutoMovieModelUnit>
> = {
  bodyLength: "m",
  bodyWidth: "m",
  bodyThickness: "m",
  bladeLength: "m",
  bladeWidth: "m",
  bladeThickness: "m",
  sliderTravel: "m",
  sliderLength: "m",
  sliderWidth: "m",
  sliderRise: "m",
  length: "m",
  width: "m",
  height: "m",
  baseThickness: "m",
  baseGap: "m",
  rollDiameter: "m",
  rollWidth: "m",
  coreDiameter: "m",
  handleDiameter: "m",
  handClearance: "m",
  tapeThickness: "m",
  cutterWidth: "m",
  cutterDepth: "m",
  cutterThickness: "m",
  mass: "kg",
};
