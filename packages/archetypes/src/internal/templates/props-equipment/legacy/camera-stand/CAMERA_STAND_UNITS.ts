import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCameraStand } from "../../../../../templates/props/AutoMovieArchetypeCameraStand";

/** Units of the camera stand measurements. */
export const CAMERA_STAND_UNITS: Readonly<
  Record<AutoMovieArchetypeCameraStand.Dimension, AutoMovieModelUnit>
> = {
  spread: "m",
  hubHeight: "m",
  legDiameter: "m",
  columnDiameter: "m",
  columnHeight: "m",
  columnTravel: "m",
  overlap: "m",
  plateWidth: "m",
  plateDepth: "m",
  plateThickness: "m",
  clampHeight: "m",
  clampTravel: "m",
  switchDiameter: "m",
  switchTravel: "m",
  panTravel: "degrees",
  tiltDown: "degrees",
  tiltUp: "degrees",
  ringDiameter: "m",
  ringThickness: "m",
  mass: "kg",
};
