import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";

/** The unit of each dimension of the dinghy. */
export const DINGHY_UNITS: Readonly<
  Record<AutoMovieArchetypeDinghy.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  beam: "m",
  mainArea: "m2",
  mass: "kg",
  boom: "m",
  luff: "m",
  rim: "m",
  draft: "m",
  bilge: "m",
  plank: "m",
  floorHeight: "m",
  floorBoard: "m",
  floorWidth: "",
  mastAhead: "m",
  gooseneck: "m",
  mastDiameter: "m",
  boomDiameter: "m",
  boomSwing: "degrees",
  jibClewAhead: "m",
  jibClewHeight: "m",
  jibSwing: "degrees",
  boardChord: "m",
  boardThickness: "m",
  boardDepth: "m",
  boardAhead: "m",
  trunkTop: "m",
  rudderChord: "m",
  rudderThickness: "m",
  rudderDepth: "m",
  rudderGap: "m",
  rudderTurn: "degrees",
  tillerLength: "m",
  extension: "m",
  gripDiameter: "m",
  sheetDiameter: "m",
  sheetTail: "m",
  helmDeckAstern: "m",
  crewDeckAhead: "m",
  deckDepth: "m",
};
