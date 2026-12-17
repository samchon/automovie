/**
 * Measurement unit of a declared dimension: `kg/m2` is a sheet's mass per
 * square metre and `kg/m` a line's mass per metre. The empty string marks a
 * count or a ratio.
 */
export type AutoMovieModelUnit =
  | "m"
  | "kg"
  | "kg/m2"
  | "kg/m"
  | "degrees"
  | "N"
  | "m/s"
  | "s"
  | "";
