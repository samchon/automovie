/**
 * Measurement unit of a declared dimension. `m2` is area in square metres, `m3`
 * volume in cubic metres, `kg/m3` a density, `kg/m2` a sheet's mass per square
 * metre, `kg/m` a line's mass per metre, `N` a force and `J` an energy, such as
 * the one that breaks a pane. The empty string marks a count or a ratio.
 *
 * Stream laws can name a duration in seconds or a speed in metres per second.
 */
export type AutoMovieModelUnit =
  | "m"
  | "m2"
  | "m3"
  | "s"
  | "m/s"
  | "m3/s"
  | "kg"
  | "kg/m3"
  | "kg/m2"
  | "kg/m"
  | "degrees"
  | "N"
  | "J"
  | "";
