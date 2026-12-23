import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";

/** Each throwing circle dimension's unit. */
export const THROWING_CIRCLE_UNITS: Readonly<
  Record<AutoMovieArchetypeThrowingCircle.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  length: "m",
  lineHeight: "m",
  sunk: "m",
  rim: "m",
  line: "m",
  lineLength: "m",
  tape: "m",
  sector: "degrees",
  sectorNear: "m",
  sectorLength: "m",
  stopSpan: "degrees",
  stopWidth: "m",
  stopHeight: "m",
  width: "m",
  radius: "m",
  arcWidth: "m",
  mass: "kg",
  halfSector: "degrees",
  sectorStart: "m",
  stopEnd: "degrees",
  stopChord: "m",
  arcDiameter: "m",
  arcEnd: "degrees",
  arcSpan: "m",
  arcReach: "m",
};
