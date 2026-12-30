import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";

/** Units of the ritual-prop measurements. */
export const RITUAL_PROPS_UNITS: Readonly<
  Record<AutoMovieArchetypeRitualProps.Dimension, AutoMovieModelUnit>
> = {
  tassels: "",
  diameter: "m",
  faceDiameter: "m",
  seatSide: "m",
  height: "m",
  width: "m",
  length: "m",
  thickness: "m",
  kneeDistance: "m",
  palmDistance: "m",
  foreheadDistance: "m",
  zoneWidth: "m",
  zoneDepth: "m",
  coreDiameter: "m",
  coatedDiameter: "m",
  bareLength: "m",
  wallThickness: "m",
  floorThickness: "m",
  ashDepth: "m",
  footHeight: "m",
  footDiameter: "m",
  mass: "kg",
};
