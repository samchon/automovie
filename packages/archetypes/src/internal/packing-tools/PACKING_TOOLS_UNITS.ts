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
  handleLength: "m",
  handleWidth: "m",
  handleDepth: "m",
  frameThickness: "m",
  rollDiameter: "m",
  rollWidth: "m",
  coreDiameter: "m",
  rollerDiameter: "m",
  rollerDrop: "m",
  leadLength: "m",
  tapeThickness: "m",
  cutterDepth: "m",
  cutterThickness: "m",
  cornerCut: "m",
  channelHeight: "m",
  slitWidth: "m",
  axleDiameter: "m",
  pinDiameter: "m",
  mass: "kg",
};
