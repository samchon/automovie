import type { AutoMovieModelUnit } from "@automovie/interface";

import type { KayakDimension } from "./KayakDimension";

export const KAYAK_UNITS: Readonly<Record<KayakDimension, AutoMovieModelUnit>> = {
  length: "m", beam: "m", depth: "m", cockpitLength: "m", cockpitWidth: "m", mass: "kg",
  draft: "m", wall: "m", coaming: "m", seatWidth: "m", seatDepth: "m", seatHeight: "m",
  seatAstern: "m", backHeight: "m", footAhead: "m", footHeight: "m", footSpacing: "m",
  footTravel: "m", plateWidth: "m", plateHeight: "m", plateTilt: "degrees",
};
