import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../../../../templates/props/AutoMovieArchetypeClinicalMedical";

/** Units of the clinical equipment measurements. */
export const CLINICAL_UNITS: Readonly<
  Record<AutoMovieArchetypeClinicalMedical.Dimension, AutoMovieModelUnit>
> = {
  chestDiameter: "m",
  chestThickness: "m",
  tubeDiameter: "m",
  stemLength: "m",
  armLength: "m",
  earSpread: "m",
  earDiameter: "m",
  barrelLength: "m",
  barrelDiameter: "m",
  flangeDiameter: "m",
  needleLength: "m",
  needleDiameter: "m",
  capLength: "m",
  stroke: "m",
  length: "m",
  width: "m",
  thickness: "m",
  probeLength: "m",
  probeDiameter: "m",
  buttonSize: "m",
  travel: "m",
  diameter: "m",
  coreDiameter: "m",
  tailLength: "m",
  tailThickness: "m",
  poleDiameter: "m",
  handleLength: "m",
  footHeight: "m",
  sag: "m",
  mass: "kg",
};
