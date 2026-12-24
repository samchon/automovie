import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";

/** Units of the garment storage measurements. */
export const GARMENT_STORAGE_UNITS: Readonly<
  Record<AutoMovieArchetypeGarmentStorage.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  thickness: "m",
  stock: "m",
  shoulderStock: "m",
  hookHeight: "m",
  hookWire: "m",
  hookRadius: "m",
  depth: "m",
  postDiameter: "m",
  railDiameter: "m",
  lowerRailHeight: "m",
  mass: "kg",
};
