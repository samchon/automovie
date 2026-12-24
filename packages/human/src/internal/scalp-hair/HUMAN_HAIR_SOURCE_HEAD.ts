/**
 * Size of the head on which the sources of the hair laws write them, metres.
 *
 * The eyes, at which AutoMovie centres a head, lie 6 mm under its centre. The laws
 * keep these numbers and a generated head scales the result by its own
 * measurements.
 *
 * @reference Humanoit src/hair-studio/curves.js at ab8ca9cf (MIT): the half extents of
 *   its head, .084 by .111 by .105 around [0, 1.61, .01].
 */
export const HUMAN_HAIR_SOURCE_HEAD: {
  /** Half breadth. */
  readonly breadth: number;
  /** Height of the vertex over the eyes. */
  readonly height: number;
  /** Half depth. */
  readonly depth: number;
  /** Height of the eyes over the floor. */
  readonly eyes: number;
  /** Middle of the head forward of the figure's axis. */
  readonly middle: number;
} = { breadth: 0.084, height: 0.117, depth: 0.105, eyes: 1.604, middle: 0.01 };
