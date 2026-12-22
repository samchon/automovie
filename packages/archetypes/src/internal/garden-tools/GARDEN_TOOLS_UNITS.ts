import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";

/** Units of the garden-tool measurements. */
export const GARDEN_TOOLS_UNITS: Readonly<
  Record<AutoMovieArchetypeGardenTool.Dimension, AutoMovieModelUnit>
> = {
  handleLength: "m",
  handleDiameter: "m",
  neckLength: "m",
  neckDiameter: "m",
  bladeLength: "m",
  bladeWidth: "m",
  bladeDepth: "m",
  bladeThickness: "m",
  gripLength: "m",
  handleWidth: "m",
  handleThickness: "m",
  handleSpread: "m",
  opening: "degrees",
  potTopDiameter: "m",
  potBottomDiameter: "m",
  potHeight: "m",
  potWall: "m",
  handleSide: "m",
  potFloor: "m",
  potClear: "m",
  rootTopDiameter: "m",
  rootBottomDiameter: "m",
  rootHeight: "m",
  stemHeight: "m",
  stemDiameter: "m",
  leafLength: "m",
  leafWidth: "m",
  mass: "kg",
};
