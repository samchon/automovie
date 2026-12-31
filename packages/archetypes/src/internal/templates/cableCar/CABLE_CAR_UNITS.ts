import type { AutoMovieModelUnit } from "@automovie/interface";

import type { CableCarDimension } from "./CableCarDimension";

export const CABLE_CAR_UNITS: Readonly<Record<CableCarDimension, AutoMovieModelUnit>> = {
  hangerLength: "m", hangerDiameter: "m", cabinLength: "m", cabinWidth: "m", cabinHeight: "m",
  wall: "m", sill: "m", doorWidth: "m", seatHeight: "m", seatDepth: "m", mass: "kg",
};
