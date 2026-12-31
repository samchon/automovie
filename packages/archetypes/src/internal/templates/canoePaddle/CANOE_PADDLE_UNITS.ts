import type { AutoMovieModelUnit } from "@automovie/interface";

import type { CanoePaddleDimension } from "./CanoePaddleDimension";

export const CANOE_PADDLE_UNITS: Readonly<Record<CanoePaddleDimension, AutoMovieModelUnit>> = {
  length: "m",
  bladeLength: "m",
  bladeWidth: "m",
  gripSetback: "m",
  mass: "kg",
  shaftDiameter: "m",
  gripLength: "m",
  topGripLength: "m",
  topGripDiameter: "m",
  bladeThickness: "m",
  bladeRidge: "m",
};
