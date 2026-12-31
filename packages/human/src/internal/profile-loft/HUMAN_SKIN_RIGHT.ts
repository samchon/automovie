import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import { HUMAN_SKIN_MIDDLE } from "./HUMAN_SKIN_MIDDLE";

export const HUMAN_SKIN_RIGHT: AutoMovieGeometryLoftAssembly.IPlace = AutoMovieGeometryLoftAssembly.reflection(
  HUMAN_SKIN_MIDDLE,
);
