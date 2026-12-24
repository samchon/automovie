import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const PROJECTILE_UNITS: Readonly<
  Record<AutoMovieArchetypeProjectile.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  length: "m",
  head: "m",
  headWidth: "m",
  headMass: "kg",
  featherLength: "m",
  featherHeight: "m",
  featherPlace: "m",
  featherThickness: "m",
  featherMass: "kg",
  pinch: "m",
  fuzeRadius: "m",
  gravity: "",
  mass: "kg",
  dragCoefficient: "",
  restitution: "",
};
