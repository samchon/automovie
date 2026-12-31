import type { AutoMovieModelUnit } from "@automovie/interface";

import type { OarPartDimension } from "./OarPartDimension";

/** The unit of each size and angle of one oar in its lock. */
export const OAR_UNITS: Readonly<Record<OarPartDimension, AutoMovieModelUnit>> = {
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
