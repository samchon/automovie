import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";

/** Each ski dimension's unit, which its band and any model's figure share. */
export const SKI_UNITS: Readonly<
  Record<AutoMovieArchetypeSki.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  thickness: "m",
  tip: "m",
  waist: "m",
  tail: "m",
  stance: "m",
  tipLength: "m",
  tipRise: "m",
  tailLength: "m",
  tailRise: "m",
  endWidth: "m",
  endThickness: "m",
  camber: "m",
  contact: "m",
  soleLength: "m",
  bindingLength: "m",
  bindingWidth: "m",
  bindingHeight: "m",
  heelLift: "degrees",
  linearMass: "kg/m",
  mass: "kg",
  flex: "m",
};
