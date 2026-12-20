/**
 * Measurement unit of a declared dimension. `m2` is area in square metres,
 * `kg/m2` is a sheet's mass per square metre, `kg/m` a line's mass per
 * metre, `N` a force and `J` an energy,
 * such as the one that breaks a pane. The empty string marks a count or a
 * ratio.
 *
 * A model is still, so no unit carries time. Speeds and durations belong to
 * motion.
 */
export type AutoMovieModelUnit =
  | "m"
  | "m2"
  | "kg"
  | "kg/m2"
  | "kg/m"
  | "degrees"
  | "N"
  | "J"
  | "";
