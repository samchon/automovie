import type { AutoMovieModelUnit } from "@automovie/interface";

/**
 * Unit a declared number is read in: one a dimension can have, one written in
 * base units as `combineModelUnits` writes a product, or `null` for a number
 * whose unit another field of the same declaration decides, such as a travel in
 * the unit of its joint's kind, or whose size says nothing, such as one of a
 * direction, which may be a rise and a run in metres. A radian is a ratio, so
 * it is `""`.
 */
export type ModelFieldUnit =
  | AutoMovieModelUnit
  | "1/m"
  | "1/s"
  | "s"
  | "m/s"
  | "m/s2"
  | "kg/s2"
  | "kg/m/s2"
  | "kg*m3/s2"
  | null;
