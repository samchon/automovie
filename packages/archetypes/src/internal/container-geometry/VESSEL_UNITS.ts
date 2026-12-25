import type { AutoMovieModelUnit } from "@automovie/interface";

import type { IVesselInputs } from "./IVesselInputs";


export const VESSEL_UNITS: Readonly<
  Record<IVesselInputs.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  height: "m",
  mass: "kg",
};
