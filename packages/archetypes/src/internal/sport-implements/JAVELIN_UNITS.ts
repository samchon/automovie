import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";

/** Each javelin dimension's unit. */
export const JAVELIN_UNITS: Readonly<
  Record<AutoMovieArchetypeJavelin.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  balance: "m",
  cordWidth: "m",
  headLength: "m",
  tip: "m",
  nose: "",
  headEnd: "",
  front: "",
  rear: "",
  tail: "",
  end: "m",
  mass: "kg",
};
