import type { AutoMovieModelUnit } from "@automovie/interface";

import { DOOR_UNITS } from "./DOOR_UNITS";
import type { DoorDrawDimension } from "./DoorDrawDimension";

/** Units of every door dimension, including the clear width and the optional deadbolt's. */
export const DOOR_DRAW_UNITS: Readonly<
  Record<DoorDrawDimension, AutoMovieModelUnit>
> = {
  ...DOOR_UNITS,
  opening: "m",
  deadboltRise: "m",
  deadboltCylinderDiameter: "m",
  deadboltCylinderProjection: "m",
  deadboltThumbturnLength: "m",
  deadboltTurn: "degrees",
};
