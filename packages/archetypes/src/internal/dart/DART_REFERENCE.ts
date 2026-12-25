import type { AutoMovieArchetypeDart } from "../../models/sport/equipment/AutoMovieArchetypeDart";

/**
 * What a dart measures where its author says nothing: the middle of each range
 * read, and the shorter of its two points.
 *
 * @reference [Dimensions.com, Darts](https://www.dimensions.com/element/darts): 127
 *   to 178 mm long, a barrel 46 to 53 mm long and 6.35 to 7.11 mm across, a point
 *   of 32 or 41 mm, a standard flight 40 mm across, 18 to 26 g
 */
export const DART_REFERENCE = {
  length: 0.1525,
  pointLength: 0.032,
  barrelLength: 0.0495,
  barrelDiameter: 0.00673,
  flightWidth: 0.04,
  mass: 0.022,
} as const satisfies Readonly<Record<AutoMovieArchetypeDart.Dimension, number>>;
