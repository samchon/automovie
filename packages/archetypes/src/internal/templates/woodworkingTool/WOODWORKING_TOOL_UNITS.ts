import type { AutoMovieArchetypeWoodworkingTool } from "../../../templates/props/tool/AutoMovieArchetypeWoodworkingTool";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const WOODWORKING_TOOL_UNITS: Readonly<Record<AutoMovieArchetypeWoodworkingTool.Dimension, AutoMovieModelUnit>> = {
  blockLength: "m", blockWidth: "m", blockHeight: "m", topInset: "m", cornerCut: "m",
  sheetThickness: "m", sheetRise: "m", caseLength: "m", caseWidth: "m", caseHeight: "m",
  caseWall: "m", cornerLength: "m", cornerHeight: "m", leafLength: "m", travel: "m",
  bladeWidth: "m", bladeThickness: "m", bladeCurve: "m", hookDrop: "m", hookThickness: "m",
  lockPlace: "m", lockLength: "m", buttonRise: "m", lockTravel: "m", handleLength: "m",
  handleDiameter: "m", buttDiameter: "m", waistDiameter: "m", ferruleLength: "m",
  ferruleDiameter: "m", neckDiameter: "m", neckLength: "m", shoulderLength: "m",
  bladeLength: "m", bevelLength: "m", leaves: "", mass: "kg",
};
