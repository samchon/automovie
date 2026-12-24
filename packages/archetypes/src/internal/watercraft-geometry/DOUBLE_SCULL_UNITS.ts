import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";

/** Units of the double scull's dimensions. */
export const DOUBLE_SCULL_UNITS: Readonly<
  Record<AutoMovieArchetypeDoubleScull.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  beam: "m",
  oarLength: "m",
  mass: "kg",
  hullMass: "kg",
  oarMass: "kg",
  rim: "m",
  draft: "m",
  wall: "m",
  finDepth: "m",
  finLength: "m",
  bowAhead: "m",
  strokeAstern: "m",
  seatHeight: "m",
  seatDepth: "m",
  seatWidth: "m",
  slideTravel: "m",
  plateWidth: "m",
  plateDepth: "m",
  plateTilt: "degrees",
  plateSpacing: "m",
  heelAstern: "m",
  heelDrop: "m",
  span: "m",
  workHeight: "m",
  workStep: "m",
  lockAstern: "m",
  handleStep: "m",
  oarInboard: "m",
  loom: "m",
  gripLength: "m",
  gripDiameter: "m",
  bladeLength: "m",
  bladeWidth: "m",
  bladeThickness: "m",
  oarSweep: "degrees",
  oarRaise: "degrees",
  oarLower: "degrees",
};
