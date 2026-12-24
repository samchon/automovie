/**
 * Unit of one number in a rig, a staging or a report.
 *
 * Turns are degrees and lengths are metres everywhere in these contracts. A
 * `share` is a ratio without a unit, where 1 is the whole. `1` is a number without a
 * unit that has no whole, such as a comfort.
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
  | "share"
  | "1";
