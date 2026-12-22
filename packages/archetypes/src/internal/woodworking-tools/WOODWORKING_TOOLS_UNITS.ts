import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";

/** Units of the woodworking-tool measurements. */
export const WOODWORKING_TOOLS_UNITS: Readonly<
  Record<AutoMovieArchetypeWoodworkingTool.Dimension, AutoMovieModelUnit>
> = {
  blockLength: "m",
  blockWidth: "m",
  blockHeight: "m",
  sheetThickness: "m",
  caseLength: "m",
  caseWidth: "m",
  caseHeight: "m",
  extension: "m",
  travel: "m",
  bladeWidth: "m",
  bladeThickness: "m",
  bladeCurve: "m",
  hookDrop: "m",
  lockWidth: "m",
  lockLength: "m",
  buttonRise: "m",
  lockTravel: "m",
  handleLength: "m",
  handleDiameter: "m",
  ferruleLength: "m",
  ferruleDiameter: "m",
  neckLength: "m",
  bladeLength: "m",
  bevelLength: "m",
  mass: "kg",
};
