import type { AutoMovieModelUnit } from "@automovie/interface";

import type { KayakPaddleDimension } from "./KayakPaddleDimension";

export const KAYAK_PADDLE_UNITS: Readonly<Record<KayakPaddleDimension, AutoMovieModelUnit>> = {
  length: "m",
  bladeLength: "m",
  bladeWidth: "m",
  gripSpacing: "m",
  mass: "kg",
  shaftDiameter: "m",
  gripLength: "m",
  bladeThickness: "m",
  bladeRidge: "m",
  ferruleLength: "m",
  featherTurn: "degrees",
};
