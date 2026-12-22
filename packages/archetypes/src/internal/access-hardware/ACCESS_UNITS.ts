import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";

/** Units of the access hardware measurements. */
export const ACCESS_UNITS: Readonly<
  Record<AutoMovieArchetypeAccessHardware.Dimension, AutoMovieModelUnit>
> = {
  bowSize: "m",
  bladeLength: "m",
  bladeWidth: "m",
  keyThickness: "m",
  cardWidth: "m",
  cardHeight: "m",
  cardThickness: "m",
  plateWidth: "m",
  plateHeight: "m",
  plateDepth: "m",
  keySize: "m",
  keyPitch: "m",
  buttonDiameter: "m",
  buttonDepth: "m",
  travel: "m",
  mass: "kg",
};
