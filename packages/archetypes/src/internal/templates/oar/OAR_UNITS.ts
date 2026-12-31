import type { AutoMovieModelUnit } from "@automovie/interface";

import type { OarDimension } from "./OarDimension";

export const OAR_UNITS: Readonly<Record<OarDimension, AutoMovieModelUnit>> = {
  oarLength: "m",
  oarInboard: "m",
  loom: "m",
  lockBar: "m",
  lockShank: "m",
  lockRise: "m",
  gripLength: "m",
  gripDiameter: "m",
  bladeLength: "m",
  bladeWidth: "m",
  bladeThickness: "m",
  oarSweep: "degrees",
  oarRest: "degrees",
  oarLower: "degrees",
  oarRaise: "degrees",
};
