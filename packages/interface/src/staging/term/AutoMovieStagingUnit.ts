/**
 * Unit of one number in a rig, a staging or a report.
 *
 * Turns are degrees and lengths are metres everywhere in these contracts. A
 * `share` is a ratio without a unit, where 1 is the whole.
 */
export type AutoMovieStagingUnit =
  | "m"
  | "deg"
  | "s"
  | "m/s"
  | "deg/s"
  | "m/s2"
  | "deg/s2"
  | "m3"
  | "kg"
  | "N"
  | "N*m"
  | "N*s"
  | "N*m*s"
  | "W"
  | "Pa"
  | "share";
