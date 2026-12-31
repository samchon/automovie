import type { AutoMovieModelUnit } from "@automovie/interface";

import type { RailCarriageDimension } from "./RailCarriageDimension";

export const RAIL_CARRIAGE_UNITS: Readonly<Record<RailCarriageDimension, AutoMovieModelUnit>> = {
  seatHeight: "m",
};
