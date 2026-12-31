import type { AutoMovieModelUnit } from "@automovie/interface";

import type { RailPlatformDimension } from "./RailPlatformDimension";

export const RAIL_PLATFORM_UNITS: Readonly<Record<RailPlatformDimension, AutoMovieModelUnit>> = {
  vehicleWidth: "m",
  gap: "m",
  height: "m",
  length: "m",
  depth: "m",
  strip: "m",
  density: "kg/m3",
};
