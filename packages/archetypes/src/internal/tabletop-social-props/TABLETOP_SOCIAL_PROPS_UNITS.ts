import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";

/** Units of the tabletop-prop measurements. */
export const TABLETOP_SOCIAL_PROPS_UNITS: Readonly<
  Record<AutoMovieArchetypeTabletopSocialProps.Dimension, AutoMovieModelUnit>
> = {
  cardWidth: "m",
  cardLength: "m",
  cardThickness: "m",
  cut: "m",
  fanInset: "m",
  fanAngle: "degrees",
  width: "m",
  height: "m",
  length: "m",
  wall: "m",
  trayTravel: "m",
  stickLength: "m",
  stickWidth: "m",
  headLength: "m",
  headDiameter: "m",
  depth: "m",
  displayWidth: "m",
  displayHeight: "m",
  buttonDiameter: "m",
  buttonRise: "m",
  buttonTravel: "m",
  mass: "kg",
};
