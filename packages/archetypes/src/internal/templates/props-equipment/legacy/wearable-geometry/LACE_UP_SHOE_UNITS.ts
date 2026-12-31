import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLaceUpShoe } from "../../../../../templates/props/AutoMovieArchetypeLaceUpShoe";

/** Each dimension's unit. */
export const LACE_UP_SHOE_UNITS: Readonly<
  Record<AutoMovieArchetypeLaceUpShoe.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  halfBall: "m",
  midOffset: "m",
  endOffset: "m",
  tipOffset: "m",
  midChord: "m",
  endChord: "m",
  tipChord: "m",
  mass: "kg",
  soleThickness: "m",
  wall: "m",
  collarHeight: "m",
  instepHeight: "m",
  toeHeight: "m",
  railHeight: "m",
  tongueThickness: "m",
  eyeletBore: "m",
  eyeletWire: "m",
  heelSeat: "m",
  heelWidth: "m",
  heelDepth: "m",
  ball: "m",
  vamp: "m",
  railWidth: "m",
  railReach: "m",
  railEnds: "m",
  tipWidth: "m",
  tabWidth: "m",
  tongueWidth: "m",
  tongueLength: "m",
  eyeletReach: "m",
  eyeletBack: "m",
  eyeletPitch: "m",
};
